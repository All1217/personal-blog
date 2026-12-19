---
title: What to Learn About Management Systems
excerpt: From access control and logging to SSO, microservices, query governance, and AI agents, a look at the engineering behind production-grade management systems.
date: 2026-12-18
cover: 封面-en.jpg
---

![What to Learn About Management Systems: engineering topics from access control to AI](./封面-en.jpg)

Management systems are a very common graduation project topic in computer science: "Library Management System," "Pet Management System," "Food Delivery Ordering System," and so on. The vast majority of such projects stop at ordinary create, read, update, and delete. In industry, however, a management system is far more than CRUD. There really is a fundamental difference between a system someone builds for themselves to learn on and one that has run in a company's production environment for weeks on end and still runs reliably after being tested by countless business scenarios.

# Access Control System

When beginners study access control, they might start by creating a role table with a handful of roles—administrator, teacher, student—and then assigning roles to the accounts in the system: an account assigned the administrator role gets permission for every operation in the system; one assigned the teacher role can create, read, update, and delete courses and assignments but cannot ban or enable accounts or assign account roles the way an administrator can; one assigned the student role can usually only view courses and assignments—it can neither create, update, or delete them nor manage accounts and role assignments.

This model is called **RBAC (Role-Based Access Control)**, and it's the starting point for the vast majority of management systems. The chain is "user → role → permission." Its strengths are clear logic and easy maintenance. In the example above, the simplest case needs only three relational tables: a role table, a business table (such as accounts), and an adjacency table (to represent how records in the business table relate to records in the role table).

The shortcoming of pure RBAC is that it can only answer **whether** someone has a certain permission; it struggles with the question of **under what conditions** they have it. Let's look at the next scenario right away:

A group has four subsidiaries—East, South, West, and North. Each subsidiary runs several sales teams, and each sales team has staff at two levels: senior marketing manager and marketing assistant. They need to manage the group's enormous customer data. The five operations on customer data are create, delete, update, read, and audit.

```
Group
├─ East Branch
│  ├─ Sales Team 1
│  │  ├─ Senior Marketing Manager
│  │  └─ Marketing Assistant
│  ├─ Sales Team 2
│  │  ├─ Senior Marketing Manager
│  │  └─ Marketing Assistant
│  └─ ... (several sales teams)
│
├─ South Branch
│  └─ Sales Team (several)
│     ├─ Senior Marketing Manager
│     └─ Marketing Assistant
│
├─ West Branch
│  └─ Sales Team (several)
│     ├─ Senior Marketing Manager
│     └─ Marketing Assistant
│
└─ North Branch
   └─ Sales Team (several)
      ├─ Senior Marketing Manager
      └─ Marketing Assistant
```



1. Marketing assistants can only see customer data they created themselves.
2. Senior marketing managers can only query customer data belonging to their own sales team.
3. The group owner only wants to see customer reports at the subsidiary level, not customer data at the sales-team level, so there isn't too much data to get through.
4. Group finance, for auditing purposes, needs to be able to see all customer data across the group.
5. On top of that, different roles have different operation permissions on the same customer data table: group finance can create, delete, update, read, and audit customer data; the group owner can query and audit it; marketing assistants and senior marketing managers can create, delete, update, and read, but cannot audit...
6. Sales Team 1 at the East Branch is a special case: that team's senior marketing manager must be able to see customer data for all sales teams in the East Branch, but not data from other branches.
7. ...

Now look back at the **RBAC (Role-Based Access Control)** model we started with: can it still handle scenarios this complex? For the first four rules, barely—just add more roles: a marketing assistant role, a senior marketing manager role, a group owner role, a group finance role...

But what about rules five and six? How would you even add roles? Assigning roles alone doesn't seem to work. You might quickly think of adding conditional checks in code, like this:

- `if (account role == group finance) then grant it the five capabilities create, delete, update, read, and audit`
- `if (account role == group owner) then grant only the two capabilities query and audit`
- ...

Doing this is not wrong, but it introduces another problem: requirements change, code doesn't. Today the group owner can only query and audit; tomorrow he says, "I want to be able to create, update, and delete too, and check the customer data personally"; the day after, he says, "No, I don't have the energy for that much work—change it back to query and audit only." So you'd be running off to change the code over and over, once a day, maybe once an hour.

And this is only four branches and five or six roles. In reality, a group might have five or six levels of organization, with dozens of peer organizations at each level; and the roles can't be limited to the handful above—there are also IT administrators, auditors, cashiers, procurement staff, legal specialists, logistics staff, external visitors. And it isn't just the group owner who comes to you to change permissions every day; everyone in the group using this system might ask you to adjust their permissions... You immediately realize that changing code isn't going to cut it. There has to be a permission model architecture that combines the fine-grained flexibility at the code level with the broad generality of RBAC.

That approach of hardcoding conditions in code is essentially using hardcoding to simulate ABAC; **ABAC (Attribute-Based Access Control)**, by contrast, makes decisions dynamically based on user attributes (department, rank), resource attributes (creator, sensitivity level), and environmental attributes (time, location). It is more flexible, but its policies are complex and it demands strong governance. A typical policy: "Allow reading only when the user's department equals the resource's department, the rank is ≥ 5, and the current time is within working hours." For real medium-to-large systems, the mainstream choice is a hybrid model: **use RBAC for stable "yes/no" authorization and ABAC for "conditional tightening."** For example, RBAC grants "business staff can query customers," and ABAC adds the constraint "they can only query customers they created themselves." This hybrid model is the architecture that "combines fine-grained flexibility at the code level with the broad generality of RBAC."

Concretely, this model balances flexibility and generality through layered governance. One way to think about it:

- **Layer 1: Functional permissions (operation/API level)** — answers "can the user perform a given action?" This is the most basic layer, with granularity ranging from menus and buttons all the way down to specific API endpoints. In practice, to avoid role explosion, the control point is usually upgraded from roles to **resource permission codes** (such as `clue:list`, `clue:edit`): roles are only responsible for "grouping people," and permission codes are responsible for "authorizing specific actions." The backend must check independently on every endpoint; hiding a button in the frontend is no substitute for enforcement on the backend.
- **Layer 2: Data permissions (row/scope level)** — answers "which data rows can the user see?" This is the layer where problems most often arise. Common data scopes include: self, own department, own department and sub-departments, custom scope, all, and so on. In implementation, you need to dynamically append `WHERE` conditions at the data access layer (such as MyBatis interceptors or ORM filters), for example `project_id IN (the set of projects the user is authorized to access)`, pushing the filtering logic down so business code doesn't have to repeat it.
- **Layer 3: Field permissions (column/sensitivity level)** — answers "within the same row, which columns can the user see and modify?" For example, an HRBP can see employee names, but only a compensation specialist can see salary fields; or ID card numbers are displayed masked. This layer is often overlooked, but it is crucial in management systems that deal with sensitive information.

Data permissions aren't judged out of thin air. If the system says "marketing assistants can only see customers they created," the customer table needs a creator field; if it says "senior marketing managers can only see customers in their own sales team," the user table needs the user's organization, and the customer table needs the customer's organization; if it says "group finance can see the whole group," the organization table must be able to express the hierarchy among group, branch, and sales team; if it says "the senior marketing manager of Sales Team 1 at the East Branch can see all teams in the East Branch," you can't just hardcode that by role—you need a configurable data scope rule table that expresses "who, under what conditions, can see which organizational scope."

In other words, functional permissions answer "can you perform this action" and data permissions answer "which rows can you see," but between those two questions hides a more fundamental one: **who do these rows belong to, which organization does a person belong to, and at what granularity is authorization scope expressed?** Without an organization and data-ownership model, the ABAC condition "user department equals resource department" can't be computed, and the MyBatis interceptor doesn't know what condition to append to the SQL, so in the end you fall back to scattering `if` statements throughout your business code.

So before building it, you should at least model three things clearly: first, the organization tree—the group, branches, and sales teams express parent-child relationships with `parent_id` or a path field; second, personnel affiliation—the user table needs `org_id`, and where necessary keep historical organization relationships so that after a transfer the old data permissions aren't cut off all at once; third, data ownership and authorization scope—the customer table needs creator and owning-organization fields, and the authorization scope must be able to express types like self, own department, own department and sub-departments, specific organizations, and all. Special rules like "Team 1 sees all teams in the East Branch" belong better in a data scope rule table than in code like `if (user == Team 1 manager)`.

So we can implement it this way:

1. First, create the tables: the classic RBAC table structure from the beginning. Core tables include the `user table`, `role table`, `permission table` (with `permission_code`, `resource_type`, etc.), `user-role relation table`, and `role-permission relation table`. If role inheritance is supported, the role table can add a `parent_id` field. If you need user-level direct authorization, you can add a "user-permission" relation table, whose priority is usually higher than role permissions.
2. Set up a mechanism to load permissions for an account—for example, on login or on each request, load the set of permission codes according to the account's roles in the tables. To avoid hitting the database on every check, **caching is recommended**. A common approach is to store the user's permission set in Redis under a key like `user:permission:{userId}` with a sensible expiration policy. When permissions change, actively invalidate the relevant caches through a message or event mechanism. At a million-user scale, a "role + version number" caching strategy is preferable to clearing user caches one by one.
3. Next, install interception checks along the code's execution path. Loading permissions for an account in the previous step is like issuing citizens a "road pass"; but after issuing the pass, someone has to actually check it on the road—otherwise it's useless, because nobody checks. Installing interception checks along the code's execution path is the equivalent of checking citizens' passes on the road. Here's a typical design using the Spring stack:
   1. **Functional permission checks**: preferably **annotation-based AOP**. Define a custom `@RequirePermission("clue:edit")` annotation, and use an `@Around` aspect to intercept before method execution, pulling the current user's permission codes from the security context and matching them. In a Spring Security environment, after enabling `@EnableMethodSecurity`, you can use `@PreAuthorize("hasAuthority('clue:edit')")` directly for method-level fine-grained control. To guard against omissions, you can scan all controller methods at application startup and require a permission annotation, failing startup otherwise.
   2. **Data permission checks**: usually implemented at the **persistence layer**. Intercept SQL with a MyBatis plugin or JPA `@Filter`, and automatically append row-level filtering conditions based on the current user's permission scope.
   3. **Coarse-grained fallback**: for endpoints with fixed URL patterns, you can do a fast route-level authentication check in a `Filter` or `HandlerInterceptor`, but this should not replace method-level fine-grained checks.

In the age of AI, we don't need to hand-write code to implement this mechanism—we just write a good prompt and hand it to AI:

```
You are a backend architect with production experience. Please help me design and implement an access control system for a "group customer data management system." The goal is not a course demo that only does CRUD, but a permission solution that combines RBAC and ABAC, can be implemented on the Spring stack, and requires as few code changes as possible when permission requirements change later.

【Project Background】
A group has four subsidiaries—East, South, West, and North. Each subsidiary runs several sales teams, and each sales team has staff at two levels: senior marketing manager and marketing assistant. The system needs to manage the group's enormous customer data, with five operations on customer data: create, delete, update, read, and audit.

【Business Rules】
1. Marketing assistants can only see customer data they created themselves.
2. Senior marketing managers can only query customer data belonging to their own sales team.
3. The group owner only sees customer reports at the subsidiary level, not customer details at the sales-team level.
4. Group finance, for auditing purposes, can view all customer data across the group.
5. Different roles have different operation permissions on the same customer data table: group finance can create, delete, update, read, and audit; the group owner can query and audit; marketing assistants and senior marketing managers can create, delete, update, and read, but cannot audit.
6. Sales Team 1 at the East Branch is a special case: that team's senior marketing manager can view customer data for all sales teams in the East Branch, but not data from other branches.
7. Later, roles such as IT administrator, auditor, cashier, procurement staff, legal specialist, logistics staff, and external visitor may be added; the organization hierarchy may get deeper, and permission requirements will change frequently—it cannot rely on hardcoded if-else.

【Tech Stack】
Spring Boot 3.x, Spring Security, MyBatis-Plus/MyBatis, MySQL 8, Redis, JWT, Maven. Backend APIs follow RESTful style with a unified response structure and global exception handling.

【Code Standards】
1. Clear layering: separate Controller, Service, Mapper, DTO, VO, and Entity; do not put business logic in controllers.
2. Name permission codes consistently using the "resource:action" format, e.g. clue:list, clue:create, clue:update, clue:delete, clue:audit.
3. Prefer annotation-based AOP or Spring Security method-level annotations for functional permission checks; push data permission checks down to the persistence layer so each business method doesn't repeat WHERE assembly.
4. Comment key code to explain why it's designed this way; don't give only concepts, and don't dump the entire project's code at once.

【Database and Data Sources】
MySQL 8. Core tables include user, role, permission, user-role relation, and role-permission relation; the permission table contains fields such as permission_code and resource_type. The role table supports parent_id for role inheritance; if user-level direct authorization is needed, a user-permission relation table can be added, and you should explain that its priority is higher than role permissions. The customer data table needs fields such as creator, subsidiary, and sales team to support row-level filtering.

【Other Requirements】
1. Use the hybrid model of "RBAC for stable yes/no authorization, ABAC for conditional tightening."
2. Design permissions in three layers: functional permissions answer "can a given action be performed"; data permissions answer "which data rows can be seen"; field permissions answer "within the same row, which columns can be seen and modified."
3. Cache the permission set in Redis under a key like user:permission:{userId}; explain the expiration policy and the cache invalidation plan after permission changes; at a million-user scale, prefer a "role + version number" caching strategy.
4. Functional permission checks must prevent omissions: you can scan controller methods at application startup and require permission annotations, failing startup otherwise.
5. Append WHERE conditions dynamically for data permissions through a MyBatis interceptor or similar mechanism, supporting data scopes such as self, own department, own department and sub-departments, custom scope, and all.
6. Field permissions must cover masked display of sensitive fields and control over editable fields, e.g. masking ID card numbers and making salary fields visible only to compensation specialists.
7. Provide key test cases: different roles, different organization levels, the special team, cross-subsidiary access, unauthorized access, permission changes after cache invalidation, and so on.

【Task Goals】
Based on the background above, design and implement this access control system and output in the following order:
1. Overall permission model and table structure DDL;
2. Mapping between roles, permission codes, and business rules;
3. Post-login permission loading and Redis caching design;
4. Annotation/AOP or Spring Security implementation for functional permission checks;
5. Persistence-layer interception and WHERE condition assembly for data permissions;
6. Field permissions and masking;
7. Key code snippets and pseudocode;
8. Test cases and acceptance checklist;
9. Risks of this solution and suggestions for future extension.

Please give the overall design first, then the key implementation; the code should show how to implement it, not just stay at the conceptual level.
```



In reality, production-grade management systems are far more complex than these examples and also involve multi-tenant isolation, audit logs, unauthorized access, idempotency, and other scenarios.

# Logging System

Logging can't stop at "print a few more lines with `System.out.println`" or "print the stack trace when an exception occurs." That approach only tells you what happened after the fact; it can't answer the five basic questions that a reliable logging system cares about most: who, when, on what resource, did what, with what result, and how long it took. You have to imagine yourself as a detective working a case: to solve it, the more comprehensive the information, the better; if all you know about a case is the outcome after it happened, with the cause and process completely missing, it's like the trail has gone cold and the case can't proceed.

Order management systems need logging in particular. An order is a classic long-chain business: a user creates an order, the system locks inventory, burns a coupon, and initiates payment; the payment platform calls back, the system updates the order status and notifies the warehouse to ship; along the way there may also be timeout-based order closing, exception retries, user cancellation, refunds, partial shipments, manual order edits... If any one link goes wrong, troubleshooting is a headache. Imagine this:

- The user says they paid, but the order still shows unpaid.
- There's a payment callback on the statement, but the corresponding order in the system has vanished into thin air.
- The user paid twice, but the warehouse shipped only once.

At that point you open the server and find the logs contain only:

```text
Order created successfully
Payment callback succeeded
Order updated successfully
...
```

Who placed the order? What's the order number? Did the callback signature verification pass? Was inventory actually deducted? What did the order status change from and to? Is this callback a duplicate notification? Did the downstream shipping service receive the message? You know none of it. You can only scratch your head; if you can't resolve it, at best you get complaints and claims for compensation, at worst you end up in court and suffer major financial loss.

So a reliable logging system should at least answer five questions: **who, when, on what resource, did what, with what result, and how long it took.** For complex business scenarios like order management systems, to make troubleshooting easier, it should answer two more: **what did the order status change from and to? Is this operation an idempotent replay?** If the system is distributed, add one more: **which services did this request pass through, and what was the call chain?**

> In multi-threaded or cluster deployments, how to pass this context information accurately is a detail worth discussing. We can do it this way: generate a `traceId` at the request entry point and put it into the MDC (Mapped Diagnostic Context), so subsequent log lines in the same thread automatically carry it; on cross-service calls, propagate the `traceId` downstream. Key context such as user ID, order number, merchant number, and channel number can also be put into the MDC uniformly at the entry point. That way a log line can at least answer "who initiated this request, for which order, and to do what," instead of bouncing around between threads and services.
>
> For a business like orders, logs are most valuable for reconstructing **state transitions**. An order system is essentially a state machine: pending payment, paid, pending shipment, shipped, completed, canceled, refunding, refunded. Every state change should record "from which state to which state, who triggered it, was it a user action or a system callback, what was the idempotency key, and what was the result." For a payment callback, for example, you shouldn't just log a line saying "payment succeeded"; you should be able to see: is this the first callback or a duplicate, did signature verification pass, was the order pending payment at the time, was inventory and the coupon locked before payment or deducted after, and are the order status update and the payment transaction record in the same transaction. When an order becomes disputed, the call-chain detail customer service and finance want is this, not a line saying "update succeeded."

But **more logs is not always better**, otherwise `INFO` floods everything, the disk fills up in three days, and when a real problem occurs you're fishing a needle out of a haystack of logs. Production environments generally layer by level: `ERROR` records exceptions that genuinely affect the business, such as database connection failures, errors thrown while handling a payment callback, or core API unavailability; `WARN` records situations that need attention but let the system keep running, such as insufficient inventory, payment failure, expired coupons, permission denied, retries, and degradation; `INFO` records key business actions, such as creating an order, payment success, canceling an order, refund requests, and shipping notifications; `DEBUG` and `TRACE` are off by default and turned on dynamically when troubleshooting. The worst sin is logging a normal business outcome like "user entered the wrong payment password" as `ERROR`—before long everyone is numb to `ERROR`, and real failures get buried.

A logging system itself is demanding on performance. Let's do the math for the order system from earlier. Suppose order-related endpoints total 2000 QPS at peak, one ordering flow passes through an average of 20 business nodes and emits 20 log lines, and a structured log line is about 1 KB after serialization. Then that's 2000 × 20 × 1 KB ≈ 40 MB/s. With 4 peak hours a day and the rest estimated at 20% of peak, the daily log volume is roughly 40 MB/s × 3600 × 4 + 40 MB/s × 0.2 × 3600 × 20 ≈ 576 GB + 576 GB ≈ 1.1 TB. And that's only one order domain—it doesn't count the gateway, payment callbacks, inventory, message queues, or scheduled jobs. When logs grow, the first thing that alarms is often not business monitoring but disk space.

This 1.1 TB isn't written out of thin air: every line has to go through string concatenation, JSON serialization, encoding, writing to a buffer, and flushing to disk or sending over the network. With synchronous file writing, a single flush easily takes several to a dozen-plus milliseconds; if every log line is flushed synchronously, at 2000 QPS log writing alone can saturate the thread pool, leaving the actual business flows with no resources to run.

For systems with lower concurrency, the performance optimizations in the Spring framework itself can still cover the system; at high concurrency, you usually need to bring in a dedicated stack—for example, a dedicated logging pipeline: on the collection side, Filebeat, Fluent Bit, or Promtail gathers logs from each machine, and when volume is large, add a Kafka layer as a buffer in the middle to avoid losing logs when the storage side has hiccups; storage and querying follow two mainstream routes—Elasticsearch + Kibana if you need strong full-text search and complex analysis, Loki + Grafana if you want low cost and fast lookup by label and `traceId`. When choosing, don't chase what's newest; the key is matching collection capability, storage cost, and query needs: for small-to-medium scale and limited budget, Fluent Bit + Loki + Grafana is often enough; when log volume is large and audit/risk-control requirements are high, then consider Filebeat + Kafka + Elasticsearch + Kibana.

There are many other considerations too, including data masking, separating audit logs from business logs, and structured output. But in the age of AI, we may not need to hand-write every line of code and build such a complex logging system from scratch; we should focus more on choosing the most suitable technical solution for the specific business scenario and writing good prompts.

# SSO Single Sign-On

A beginner's management system is usually a monolith deployed as a single instance. In that case, setting up login is simple: create an account table, write a login page on the frontend, then issue a Session or Token, have every later request carry the token, and hand it to a single gatekeeper for validation.

In the real world, though, a company might put its office system on one server, its internal management system on another, its external business system on another, its SAP system on yet another... If a particular system is big enough, it can easily be split into multiple business lines spread across several servers, or simply deployed as multiple instances to increase load capacity... Eventually the company's internal network comprises dozens of servers forming a complex web of information systems. At that point, writing a complete login mechanism independently for every system won't work, and sharing a user table isn't viable either, or you face frequent changes and blurred security boundaries.

SSO (Single Sign-On) exists precisely for this scenario. It can **let a user log in once and access every system they're authorized to use across multiple independent systems, while reducing the cost and security risk of account management.** The basic idea is to extract the "authentication" responsibility from each business system and hand it to a separate, unified identity center. When a user accesses a business system and isn't logged in, the business system redirects them to the identity center; the user logs in there once, the identity center confirms their identity and issues a "credential" to the user; the user brings that credential back to the business system, which verifies with the identity center that it's valid and, if so, allows access. On later visits to other SSO-integrated systems, the same redirect to the identity center happens, the center sees the user is already logged in and issues a credential directly, and the user passes through without noticing. Throughout, business systems no longer verify passwords themselves; they just "trust the identity center's judgment."

To implement this, we need to think through a few key questions:

**The first question: how the credential is transmitted and verified.** An early common option was the CAS protocol: after a successful login, the identity center issues a Service Ticket to the user; the business system takes that Ticket back to the identity center's backend for validation and, on success, establishes a local session. CAS's advantage is its simple protocol and clear logic, suitable for unified authentication across internal systems. Today the more mainstream choice is OIDC (OpenID Connect) based on OAuth 2.0: the identity center acts as the identity provider and the business system as the client, obtaining an ID Token and an Access Token through the authorization code flow; the ID Token carries the user's identity information directly, and the business system just verifies the signature and validates the claims. OIDC's advantages are high standardization and a mature ecosystem, and it works more smoothly with mobile apps, third-party login, and API gateways. For corporate intranets with many legacy systems, CAS is still common; for new systems that need to integrate external identity sources or mobile, OIDC is the better fit.

**The second question: cross-domain and sessions.** The identity center and business systems usually aren't under the same domain, so cookies can't be shared directly. The usual SSO approach: the identity center maintains a global session (e.g. a server-side Session, with a session ID saved in a browser cookie), and business systems each maintain their own local session. When a user visits business system A, A redirects them to the identity center, which checks that the global session is valid, generates a short-lived ticket and sends it back to A; A exchanges the ticket for user information and establishes a local session. Visiting business system B repeats the same flow, but the identity center step is seamless for the user because the global session is still there. The easiest thing to overlook here is **single sign-out**: after the user logs out at the identity center, every logged-in business system should log out too. In implementation, the identity center needs to track which business systems have established a session for this user and notify them one by one on logout; alternatively, business systems can check on every request whether the global session is still valid, or use short-lived tokens plus a blacklist/version mechanism. Many SSO solutions do login very well but leave a tail on logout: a user logs out of one system and can still use another. That's a security hole.

**The third question: Token security.** In an SSO scenario, the token is the pass; once leaked, an attacker can impersonate the user to access all connected systems. So tokens need short lifetimes, client binding, revocability, and replay protection. In the authorization code flow, the authorization code can only be used once and expires quickly; the ID Token must be checked for signature, issuer, audience, and expiry; the Refresh Token must be stored safely, ideally bound to a device or client. The Access Token should be kept on the backend where possible or use the BFF pattern, avoiding direct exposure to the browser; tokens held by the frontend must be protected against XSS theft, and sensitive operations should be re-validated. Then there's CSRF: the SSO flow relies heavily on redirects, so an attacker might forge callback requests; state parameters and nonce validation are not optional.

**The fourth question: account lifecycle.** SSO unifies login, so account management must be unified along with it. When an employee joins, the HR system triggers account creation, which is synced to the identity center; when an employee transfers, organizational changes sync to the identity center and each business system; when an employee leaves, the identity center disables the account and all connected systems lose access accordingly. The key here is a **single source of truth**: the HR system or a unified identity management platform is authoritative, and other systems obtain account and organization information through sync or the SCIM protocol, avoiding inconsistent account states across systems. Leftover accounts of departed employees are the source of many security incidents.

If the group's internal systems are mostly in-house and need to go live quickly, you could consider open-source options like Keycloak or CAS Server—the former supports OIDC, SAML, and LDAP integration, while the latter focuses more on the CAS protocol; if the company already uses a cloud provider's identity service, you can integrate directly with IAM or IDaaS on the cloud; if it's just a few internal systems and you don't want to bring in heavy infrastructure, a lightweight OIDC authentication service plus Redis for sessions is enough to start. The core of choosing isn't which product has more features or is more advanced, but whether it fits the company's business, meets the budget, whether the team can bear the maintenance cost, and whether the implementation timeline is controllable.

In the age of AI, building SSO can likewise start with AI giving you a solution skeleton. The prompt could look like this:

```
You are a backend architect with production experience. Please design and implement an SSO solution for a group. The goal is not a course demo that "can log in," but an authentication system that can be deployed in production, supports multiple system integrations, is secure and auditable, and is easy to extend later.

【Project Background】
The group has four subsidiaries—East, South, West, and North—and multiple independent internal systems including OA, HR, finance, CRM, project management, corporate email, and the reimbursement platform. The systems' tech stacks aren't fully consistent, mostly Spring Boot + Vue, with MySQL 8 as the backend database and Redis for caching; some systems are purchased SaaS whose login logic can't be modified. Currently each system maintains its own accounts and passwords, causing duplicate account creation, difficult password management, and delayed cleanup of departed employees' accounts.

【Tech Stack】
Spring Boot 3.x, Spring Security, Vue 3, MySQL 8, Redis, Nginx, Docker/Kubernetes. Authentication protocol: prefer the OIDC authorization code flow, with CAS compatibility if necessary; APIs follow RESTful style with a unified response structure and global exception handling.

【Functional Requirements】
1. Unified identity center: a user logs in once and can access all SSO-integrated business systems; unauthenticated users visiting a business system are automatically redirected to the identity center.
2. Support the OIDC authorization code flow, explaining the full interaction among the identity center, the business system, and the user's browser; if CAS is supported, explain the Ticket issuance and validation flow.
3. Token design: explain the responsibilities, lifetimes, storage locations, and validation methods of ID Token, Access Token, and Refresh Token; detail how to verify signature, issuer, audience, and expiry.
4. Session management: explain the relationship between the global session and business systems' local sessions; SameSite, Secure, and HttpOnly configuration for cross-domain cookies; how sessions are shared when the identity center is deployed in a cluster.
5. Single sign-out: distinguish frontend logout, backend logout, and global logout at the identity center; explain how the identity center notifies business systems to invalidate local sessions, or how business systems verify whether the global session/token has been revoked.
6. Account lifecycle: with the HR system or a unified identity management platform as the single source of truth, explain how accounts and organizational relationships are synced to the identity center and each business system on onboarding, transfer, and departure; explain SCIM or message-based sync.
7. Division of responsibilities with the permission system: make clear that SSO handles only authentication, while RBAC/ABAC handles authorization; explain which identity and organizational attributes the identity center passes to business systems and how business systems use them for permission decisions.
8. Security requirements: cover CSRF, state, nonce, PKCE, replay protection, Token revocation, XSS protection, and secondary verification for sensitive operations; explain why the Access Token should be kept on the backend or use the BFF pattern.
9. Multi-factor authentication and extension: explain how to later integrate SMS/OTP/MFA, social login, external IdPs, and SaaS system integration.

【Technology Selection Comparison】
Compare Keycloak, CAS Server, a self-built lightweight OIDC service, and cloud IAM/IDaaS on applicable scenarios, deployment cost, operational complexity, and extensibility; give a recommendation and rationale for this group's current situation.

【Output Requirements】
Output in the following order:
1. Overall architecture diagram and core role descriptions;
2. Interaction sequences between the identity center and business systems (login, seamless login, logout, Token refresh);
3. Core table structures or session/Token storage design;
4. Key interface definitions and key code snippets (identity center, business system integration, single sign-out);
5. Account lifecycle sync plan;
6. Security checklist;
7. Test cases: normal login, cross-system seamless login, single sign-out, Token expiry and refresh, concurrent login, account disabling, unauthorized access, CSRF attack simulation;
8. Risks, high-availability deployment recommendations, and a future extension roadmap.

Please give the overall design first, then the key implementation; the code should show how to implement it, not just stay at the conceptual level.
```



In the end, the difference between the beginner version and the production version isn't whether you can log in, but whether you have the whole set of governance thinking: **unified authentication, standard protocols, session security, single sign-out, account lifecycle, and a clear division of responsibilities with the authorization system.**

# Microservices

This topic may feel a bit remote to beginners, but as the projects you encounter grow in scale after you enter a company, you'll have to face it sooner or later.

Management systems in course projects are often a single Spring Boot project, a single database, one config file, and just a few business features, with Controller, Service, and Mapper all in the same process; you package them into a jar, throw it on a server, and it runs. In the early days of a project, such a system is the most economical choice: change one line of code and a local restart runs it; when debugging, breakpoints trace all the way from the endpoint down to the SQL; when transaction problems arise, a single `@Transactional` covers you. Overall, it's very simple to maintain.

But production systems in a company aren't so simple. Take a group's customer management system: it starts as a single Admin service covering seven or eight modules such as customers, contracts, collections, approvals, reports, notifications, and account login. The customer module and contract module inject each other's Services directly; to save effort, the reports module writes SQL that joins the customer, contract, and collection tables together. Later, sales asks for a tier field on customers, finance asks to change the collection write-off logic, the boss wants a new dashboard in reports... Every requirement touches the same project, runs the same full regression suite, and ships on the same night.

One night, a single slow SQL query in reports fills up the connection pool, and login, customers, collections—anything unrelated to reports—are dragged down in an instant, and like dominoes falling, the whole system collapses within a few minutes.

And so the problem arrives.

The business logic isn't wrong; the system ran fine until the thread pool filled up, and customers and the boss were both happy—it's just that the architecture can no longer contain rapidly swelling business demands. The road in front of the team at this point is usually "splitting": categorize by business line and split code that was squeezed into one lump into vertical "strips": customers become one strip, contracts another, notifications another... Between the strips, aim for low coupling and high cohesion, keeping each business line's problems from spilling over into unrelated lines.

This kind of split is usually not done in one go but follows a staged evolution path: **monolith → modular monolith → progressive split → microservices**. This isn't an upgrade path every system must complete; it's a trade-off: some systems are perfectly comfortable stopping at a modular monolith, some only need one or two services split out, and only a few truly need full microservices.

A modular monolith is still one process, one deployment, one database, but internally it's cut along business domains into clear modules, each owning only its own tables and exposing only explicit interfaces to the outside, with no direct cross-module table queries or injection of another module's Mapper; modules can publish in-process events and can use tools like ArchUnit to check dependency direction at build time. It retains the advantages of local transactions, a clear call stack, and simple operations, while first solving the "boundary" problem that tends to get out of control most easily.

Microservices, building on that, turn each business domain into an independently deployed service: customer, contract, and collection services each own their own database and communicate over HTTP/RPC or message queues, with different teams releasing, scaling, and owning failures independently. Boundaries go from "discipline in code" to "hard isolation of deployment and data."

But microservices have costs too. In a modular monolith, calling a method is a stack frame; after splitting into microservices, a call becomes a network request that can time out, drop packets, duplicate, or arrive out of order. The old local transaction becomes a distributed consistency problem, the old exception stack becomes a cross-service trace, and the old `@Transactional` no longer applies. **Microservices don't end with cutting the monolith apart; they trade the monolith's "one move affects the whole body" predicament for a set of distributed-systems problems.** So before you start, ask yourself: do we need fault isolation, independent scaling, and independent releases, or do we just think the code is messy? If it's just messy code, clarifying module boundaries first may be more effective than adding ten microservices. Don't split just because job postings say microservices or because the team next door did.

More reliable signals usually come from these: the same code needs multiple teams editing in parallel frequently, with releases queuing behind each other; one module's traffic or resource consumption is far higher than others and needs independent scaling; one module's failure can't be allowed to take down the whole backend; compliance or data isolation requires a domain to have independent storage; the business domain boundaries are relatively stable and the team has a clear consensus on what customers, contracts, and collections each own. Conversely, for a system maintained by three or five people, with requirements still being tried and tested frequently, no automated tests or observability, and not even CI/CD running smoothly, splitting into microservices usually just turns one problem into ten. Especially watch out for this situation: the system is slow, but actually it's just one SQL query without an index or one endpoint querying the database in a loop—adding caching, an index, read/write separation, or async processing can solve it; there's no need to escalate to an architectural revolution.

The most expensive—and hardest to reverse—question in microservices is **how to draw the boundaries**. Splitting by Controller, by database table, or by front-end page usually chops one complete business operation into several segments, ending up as a long cross-service chain; splitting by org chart means the moment the org changes, the service boundaries stop making sense. The more reliable basis is business domains and bounded contexts: a service should own a relatively complete business capability, its own set of data, and a clear reason to change. For example, customers, contracts, collections, inventory, settlement, reports, and notifications have different models and lifecycles and are good candidate boundaries; and "customer" in a CRM context may mean a sales lead, while in a finance context it may mean the invoicing entity. When the same word means different things, you should acknowledge them as two contexts instead of stuffing them into one all-purpose customer table.

> Before implementing, at least draw a context map: who calls whom, who owns what data, which calls are synchronous hard dependencies, which can become asynchronous events, and which business logic must complete within one local transaction. To judge whether a boundary is reasonable, check three things: are the module's business rules cohesive; is its data written only by itself; are its changes mainly driven by the same kind of business reason. Services aren't better the finer they're cut, either: ideally one service corresponds to a business capability a team can own independently. If, after splitting, one requirement still means changing five services and shipping five releases, then the boundary has only moved from code package names to service names—it wasn't really cut.
>
> Take the "Admin" from earlier. We can split the backend into three layers: an aggregation layer, domain services, and platform capabilities. The browser-facing backend entry point converges into an `admin-platform` (also understandable as a backend BFF): it handles menu and route aggregation, composed data for pages, and calls downstream domain services; it should be as stateless as possible, hold no business data, and do no cross-domain transactions. Real business capabilities go back to the domain services: the customer service owns customer profiles and customer permission scope, the contract service owns the contract lifecycle, the collection service owns write-offs and reconciliation, and the reports service consumes events from each domain or syncs data to build read models. Cross-cutting capabilities like authentication, permissions, audit logs, and notifications settle into platform services that all business services reuse.
>
> Be careful here: `admin-platform` shouldn't turn into a new god service. If all the business rules pile up in the aggregation layer and domain services degenerate into database proxies that only do CRUD, then you've just moved the monolith from the backend to the BFF, with the problems intact. The aggregation layer should only do "orchestration" and "assembly": calling downstream services in parallel, trimming fields, assembling views, handling partial failures and degradation; domain rules and write operations still belong to the corresponding domain services. Another common mistake is "splitting the process but not the database": several services still connect to the same database and join each other's tables. A system like that is a **distributed monolith (Distributed Monolith)**: it has both the coupling of a monolith and the complexity of a distributed system, the worst form of all. Once table structure becomes a public interface between services, any field change triggers another domino effect.
>

**When splitting, don't flip the table all at once either.** A steadier approach is the Strangler Fig pattern: first put a gateway or facade in front of the original monolith, gradually route new features and some read requests to new services while the monolith keeps the old implementation as a fallback; each time you split out a service, move ownership of the corresponding data with it; during migration you can use dual writes, CDC (change data capture), or scheduled reconciliation to keep old and new data consistent, and compare results on both sides with shadow traffic; once the new path has run stably for a while, switch write traffic and retire the old code. As for migration pacing, the usual rule is "edges before core, reads before writes, stateless before stateful, weak transactions before strong transactions": loosely coupled modules like audit logs, notifications, and reports can be split first, while strong-transaction paths like orders, payments, and inventory should wait until boundaries, idempotency, and reconciliation mechanisms are mature. Every step must allow grayscale rollout and rollback, rather than hoping a one-shot switch succeeds.

After splitting out services, the real hard problems are just beginning. The complexity of a monolith lives in the code; the complexity of microservices lives between the services.

**The first question: after data isolation, how do you query lists and reports?** Each service owns its own database or schema, and services no longer join each other directly. A backend list page might need to show customer name, contract count, most recent collection amount, and the owning organization all at once—data spread across three services. A common approach is for the aggregation layer to call multiple services in parallel and assemble the result, but be careful: pagination and sorting can't simply be done in memory, because with large data volumes you get N+1 calls of "first fetch a page of customers, then query contracts for each." A better way is to build read models per query scenario: domain services publish events, and a reporting or query service consumes them to maintain a wide table suited for display; fields with high real-time requirements go through API aggregation, while statistical and list queries go through read models or a data warehouse. Redundant data across services isn't a mistake, as long as it's clear who is the source of truth, how much sync delay there is, and how inconsistency gets repaired.

**The second question: how does unified authentication and authorization get through so many services?** Usually the gateway handles OIDC/JWT uniformly—verifying signature, expiry, and audience—and passes context such as user ID, organization, tenant, and traceId downstream; each business service still must independently validate the token and permissions, and must not blindly trust a request because it came from the intranet or the gateway. The gateway can do coarse-grained interception and routing, but fine-grained functional and data permissions still belong in the specific service, otherwise the gateway becomes a god component that knows everything. Calls between services also need an identity: use mTLS, service accounts, or short-lived client tokens to prevent lateral movement inside the network. When the aggregation layer calls downstream services it must preserve the original user identity; it can't uniformly use a system account with all permissions, or the permission system becomes a formality.

**The third question: as call chains get longer, how do you keep one slow service from dragging everything down?** Every remote call in microservices needs a timeout; retries only for idempotent operations, with exponential backoff and jitter; circuit breakers, rate limiting, bulkhead isolation, and degradation to prevent a slow downstream from filling upstream thread pools and letting failures spread along the call chain. The aggregation layer can return partial data: for example, if the reporting service is temporarily unavailable, the list page can still show basic customer information, marking only the statistics area as "loading" or "temporarily unavailable" rather than failing the whole page. At the same time, logs, metrics, and distributed tracing must keep up: use traceId to string together all the services a request passes through, and record each span's duration and status; otherwise, when something goes wrong, you're reduced to flipping through logs service by service. The traceId propagation, structured logging, and centralized search covered in the logging chapter are where they really pay off.

**The fourth question: how do you guarantee data consistency across services?** This is where microservices are most prone to trouble. The order is written to the order database, inventory is deducted in the inventory service, the coupon is redeemed in the marketing service—if you still imagine wrapping it all in one transaction like a monolith, you're left with distributed transaction options like 2PC/XA, TCC (Try-Confirm-Cancel), or Saga. 2PC has synchronous blocking, single-coordinator, and performance problems, and support across databases and message middleware is uneven, so it's usually considered only in a very small number of strong-consistency scenarios; the more mainstream approach is to accept that the system will be briefly inconsistent and use **local transactions + a transactional outbox (Transactional Outbox) + idempotent consumers** to get it back to consistency as quickly as possible.

> Concretely, the business service updates its business tables and inserts a pending event into an `outbox` table within the same local transaction; a separate relay task or CDC then delivers the outbox events to the message queue. That way the business change and the event record either both succeed or both fail, and you don't get "the order status changed but the message was lost." Message queues usually deliver at least once (at-least-once), so consumers must deduplicate by message ID or business idempotency key, retry failed processing, and route messages that exceed the retry count to a dead-letter queue, with scheduled reconciliation tasks as a safety net. For business processes that span multiple services, Saga can break a big transaction into a set of local transactions, each with a corresponding compensating action—for example, release the coupon if inventory reservation fails, or close the order if payment times out; Saga can be implemented as orchestration or choreography, but it has no global isolation, and intermediate states are visible externally, so state machines, reserved resources, and compensation logic must be designed up front rather than patched after a partially completed state shows up in production.
>
> The core concern of consistency is still making reasonable trade-offs: which data can tolerate a few seconds of delay, which must be strongly consistent, and when things are inconsistent, what the user sees, how it's compensated, and who reconciles. If you can't think these through, no amount of distributed transaction frameworks will help—you're just planting mines and waiting for the day one goes off, much like the monolith at the start kept absorbing requirements.
>

In the age of AI, you can have AI help you make architectural judgments and splitting plans, but it can't skip the constraints for you. The prompt should first spell out team size, business domains, pain points around change, the existing tech stack, and operational capability, and ask it to give a judgment first, then a plan, instead of defaulting to "go microservices." You could write:

```
You are a backend architect with production experience. Please design an architecture evolution plan for a group's customer management system. The goal is not "upgrade a course demo to microservices," but to find the right balance for the current stage among change cost, fault isolation, team collaboration, and operational complexity. Don't assume microservices are necessarily better than a monolith, and don't give only concepts; give actionable judgment criteria and a migration path.

【Project Background】
The group's customer management system is currently a single Spring Boot monolith Admin service, containing modules such as customers, contracts, collections, approvals, reports, notifications, and account permissions, all sharing one MySQL 8 database. The development team is about 8 people, daily request volume is moderate, but report query peaks slow down core APIs. Modules directly inject each other's Services, and reports join multiple business tables directly; permission checks are scattered across modules; every release needs a full regression, and two sub-teams often block each other on releases. The team already has basic CI, Redis, message queues, and Docker, but no dedicated operations staff, and Kubernetes and distributed tracing haven't been implemented yet.

【Tech Stack】
Spring Boot 3.x, Spring Security, MyBatis-Plus, MySQL 8, Redis, RabbitMQ or Kafka, Vue 3, Docker; components such as Spring Cloud Gateway and Nacos may be considered later (explain whether they're really needed).

【Constraints and Principles】
1. First judge whether the current stage suits continuing the monolith, a modular monolith, a progressive split, or full microservices, and explain why; if a modular monolith meets the goal, say so explicitly—don't do microservices for microservices' sake.
2. The team is small and has no dedicated operations staff, so you can't assume mature platform-engineering capability; every option must account for operational complexity and learning cost.
3. For data consistency, prioritize eventual consistency that the business can accept; don't default to 2PC/XA; if distributed transactions are used, explain applicability and costs.
4. Long-term shared database tables, direct cross-service joins, and accessing another service's data by bypassing the service are not allowed.
5. After splitting, unified authentication and authorization, unified logging and traceId-based tracing, observability, and rollback-ability must be maintained.

【Task Requirements】
1. Diagnose the main problems in the current architecture, distinguishing which are code and module boundary issues and which truly require splitting into independent services;
2. Give 2-3 target architecture options (e.g. modular monolith, admin-platform aggregation layer + a few domain services, a fairly complete microservices architecture), compare them on business complexity, team cost, delivery speed, operational burden, fault isolation, etc., and make a recommendation;
3. Draw the context map for the recommended option: service/module list, responsibility boundaries, data ownership, synchronous calls, and asynchronous events;
4. Explain how an Admin service coupled to all business domains can be split into admin-platform and domain services, and clarify the aggregation layer's responsibility boundaries to avoid creating a new god service;
5. Data layer design: per-service database/schema isolation, cross-service queries and report read models, necessary data redundancy and reconciliation; explain how dual writes, CDC, or shadow traffic can ensure a smooth migration;
6. Unified authentication and authorization: explain SSO/OIDC, coarse-grained gateway validation, fine-grained permissions inside services, user context propagation, and inter-service authentication;
7. Service calls and aggregation: timeouts, retries, circuit breaking, rate limiting, degradation, idempotency, and the API design of the BFF/aggregation layer;
8. Consistency design: the outbox table DDL, event delivery, and idempotent consumption flow for the transactional outbox; where necessary, explain Saga orchestration, compensation, and intermediate states;
9. Observability and operations: logs, metrics, distributed tracing, alerting, configuration management, CI/CD, service release and version compatibility, and an estimate of the capabilities the team needs to build;
10. Migration roadmap: split in stages following edges-before-core, reads-before-writes, and grayscale/rollback principles, with acceptance criteria and rollback plans for each stage;
11. Key code/pseudocode: only snippets that show the implementation path, e.g. outbox writes, idempotent consumption, aggregation-layer parallel calls and degradation; don't dump a full project's code;
12. Tests and risks: test cases for cross-service consistency, duplicate messages, service timeouts, partial failures, unauthorized access, migration dual-write inconsistency, rollback, etc., plus the main risks and countermeasures.

【Output Requirements】
Output in the following order:
1. Architectural judgment and recommendation;
2. Option comparison and rationale;
3. Target architecture and context map;
4. Service boundaries and data ownership;
5. Authentication and authorization, service aggregation, reliability, and consistency design;
6. Phased migration plan, acceptance, and rollback;
7. Key table structures and key code snippets;
8. Test cases, risk list, and future evolution suggestions.

Please give the overall design first, then the key implementation; better to split one service fewer than to end up with a distributed monolith that shares a database and still has to release changes together.
```

Microservices are not proof that a management system is "advanced," and a modular monolith is not a synonym for "outdated." What's truly priceless is the judgment to make reasonable trade-offs: knowing how to find the path that fits your current team and business, and leaving room for rollback and verification at every step.

# Query Governance and Low-Code Platforms

This topic mainly targets cases with a large number of list pages (dozens or hundreds of admin pages). Take the low-code platform JeecgBoot as an example ([JEECG — the free, open-source low-code platform (low-code development platform_AI low-code_AI application platform_workflow BPM_code generator_no-code platform_AI knowledge base)](https://www.jeecg.com/)): it already uses MyBatis-Plus and Spring Boot, yet the framework wraps another query interface on top of them, such as `QueryGenerator`. Why go to the trouble?

MyBatis handles "how SQL executes and how results map," Spring Boot handles "how requests are routed to methods"; by themselves they don't automatically accommodate the access control system in your project. A request goes from frontend to backend, through Controller-layer filtering and MyBatis assembly, and neither will recognize whether this request is permitted—you have to parse `age=18`, `name=*Zhang*`, `status=1,2,3` yourself, then assemble the operators and conditions yourself. You can do that for one or two endpoints, but when list pages balloon to dozens or hundreds, it's tedious and error-prone.

`QueryGenerator` solves this with a second layer of encapsulation. Before MyBatis assembles a request into a SQL statement, all requests must pass through QueryGenerator filtering first. It recognizes notations like `>`, `*`, and comma-separated lists and maps them to query rules such as comparison, fuzzy matching, and IN, and it pulls roles and departments from the login information to inject row-level filtering conditions automatically. As we said in the permissions chapter, data permissions must be pushed down to the persistence layer so business code doesn't repeatedly assemble `WHERE`; this query encapsulation is exactly that idea turned into a product, into a platform. This matters especially for online forms: dynamic forms have no fixed Entity or Mapper, their query conditions come from metadata configuration, and static MyBatis XML can't possibly cover them—only a query translation engine can.

This approach is common among similar products. RuoYi uses `@DataScope` plus AOP to inject data permissions before a query; the Nop platform uses `QueryBean` and `sql-lib` to manage and generate queries uniformly; diboot uses `@BindQuery` to build conditions automatically. Different names, same essence: add a **query governance layer** on top of the persistence framework. The underlying framework answers "can the query run"; the governance layer answers "where do queries come from, where are permissions injected, and how does dynamic configuration get implemented."

But one more layer of abstraction means one more cost. The most typical risk is **bypassing it breaks it**: if a developer bypasses `QueryGenerator` and hand-writes a Mapper, the configured data permissions may silently stop applying—the system looks fine while already permitting unauthorized access. So the team must establish a hard constraint: either go through the unified query entry point or explicitly take on the responsibility of permission injection; where necessary, block such bypasses via startup scanning, code review, or tests. Magic strings, hidden SQL, hard-to-pinpoint performance problems, and deep coupling to the framework are all costs this layer imposes.

So we're back to the cost trade-off: whether to build another layer on top of MyBatis isn't about whether it's "advanced"—it's about whether there are many queries, how much repetition there is, whether data permissions must be enforced, and whether there's a need for dynamic forms. If it's a small system with just a few form pages, MyBatis is enough; forcing a governance layer on top just adds operational cost. Looking further ahead, when more and more forms, lists, and processes are defined by metadata and interpreted at runtime by an engine, the system goes from "building a management system" to "building a machine that builds management systems"; at that point, the expressiveness of the metadata model, the boundary between configuration and code, and the extensibility of the platform become the new core topics.

Reference AI prompt:

```
You are an architect familiar with MyBatis, Spring Boot, and low-code platforms. Please evaluate whether a management system needs a unified query governance layer on top of MyBatis-Plus. Don't default to "more encapsulation is better," and don't just talk concepts.

【Background】
The system contains many list pages produced by a code generator; query parameter formats are inconsistent; multiple roles need row-level data permissions; and later it will need to support metadata-driven dynamic queries such as online forms. The stack is Spring Boot 3.x, MyBatis-Plus, MySQL 8, Redis, and Vue 3 on the frontend.

【Tasks】
1. Judge whether it's worth building a unified query layer now, with criteria and alternatives;
2. If needed, design the query protocol: parameter format, operator mapping, pagination and sorting, whitelisting and injection-prevention constraints;
3. Design the mandatory injection point for data permissions, explain how to prevent bypassing the unified entry point, and how to detect bypasses;
4. Explain how dynamic form queries are translated from metadata into safe, optimizable SQL;
5. Compare "unified query encapsulation" and "hand-written Mappers" on readability, performance troubleshooting, coupling, and reuse;
6. Give the minimum implementation scope, core interface design, test cases, and future evolution suggestions.

Give a judgment first, then the plan; only include key code snippets that show the implementation path.
```

# Intelligence: From "Tool" to "Participant"

We can all feel that AI is getting stronger, and it's no longer just an add-on tool: it helps you write a SQL query, polish a notification, or generate a report summary, and a human decides whether the result is correct and whether to use it. Now Agentic AI can integrate deeply into the full business flow of management systems. For example, a user throws out a sentence: "Find the customers in the East China region whose payments were overdue last month; pause new orders for those more than 60 days overdue, and for the rest generate collection reminders and send them to the corresponding sales managers." The agent starts breaking down the intent, calling customer and contract APIs, validating data, generating messages, triggering workflows, even dividing labor and collaborating among multiple agents—all with zero human involvement.

AI can even step outside the system, from code generation, automatically adding tests, defect localization and fixing, to cutting-edge self-healing infrastructure, and take over system iteration entirely, like a seasoned programmer.

But AI getting stronger doesn't mean humans can completely take their hands off the wheel. Facing complex business scenarios in enterprise production environments, AI applications still face many challenges:

**The first challenge is latency and cost.** Traditional list queries are sub-second; a multi-agent pipeline has to understand intent, retrieve context, call models and tools multiple times, and cross-validate, so a single request taking several seconds or longer is common. Waiting three seconds in a chat box is acceptable; waiting three seconds in order submission, payment callbacks, or inventory deduction is not. So place AI where it fits: intent understanding, report interpretation, exception summaries, draft operations, and customer-service assistance can be asynchronous or streaming; core transaction paths still go through deterministic APIs. Long-running tasks should show progress and support cancellation and timeouts; don't leave users staring at a spinner guessing whether the system has hung.

**The second challenge is explainability and auditability.** Traditional systems have logs to check when something goes wrong: who, when, changed what. Agent decisions come from model parameters, context, prompts, and tool returns, and the same input may even produce different answers. Auditing can't just leave "AI handled it"; it must record the model and prompt versions, tool call parameters, snapshots of retrieved data, rule validation results, human confirmation points, and the final action executed. For high-risk operations, stick to "AI proposes, rules adjudicate, humans confirm": the model can suggest raising a customer's credit limit, suggest a refund, suggest banning an account, but it can't bypass the approval flow and execute on its own. When explaining to others, you should also be able to say clearly "why this suggestion, based on which data and which rule," not just "the model thinks so."

**The third challenge is security boundaries and new attack surfaces.** Traditional system inputs are form fields, and validation rules are relatively easy to write; an agent's input might be a contract attachment with malicious instructions, a customer note, a poisoned web page, or a knowledge-base document. Prompt injection can make it ignore existing constraints, trick it into calling tools it shouldn't, or even send sensitive data outside. The more tools it can call and the greater its permissions, the bigger the consequences when it errs or gets exploited. Give the agent permissions like you would to a new intern: which data it can see, which tools it can call, whether it can write to the database directly, and whether a human must review what it does—all pinned down with least privilege and explicit whitelists. Querying customers and deleting customers can't be the same token; sending messages and modifying financial data can't share one Agent identity.

More importantly, an agent isn't a super-account standing outside the permission system. It should have an independent identity, go through unified authentication, and be subject to the same or even stricter authorization checks as human users; every call it makes goes into the audit log with a traceId, so it can be replayed and attributed. The permissions, logging, SSO, microservices, and query governance from earlier chapters aren't obsolete in the age of AI—they've become the preconditions for an agent to take its post safely.

Which steps are worth using AI for? You can look at three dimensions: **cost of error, verifiability, reversibility**. Scenarios with low error cost, easily verifiable results, and reversible actions can be used boldly, such as summarization, classification, retrieval, drafting, and aggregating anomaly clues; scenarios with high error cost that need strong auditing and are hard to undo once executed—such as fund operations, permission changes, batch deletion, and contract approval—must keep human confirmation and deterministic rule fallbacks. Don't pursue "fully automatic, unattended" operation; pursue "AI improves efficiency, the system guards the gate, humans back it up." Truly good intelligence isn't about replacing processes with AI; it's about having AI take on the part it's good at within the process and handing the parts it isn't good at back to rules and people.

You can use AI to learn AI, and have it write you a prompt for integrating AI into a project:

```
You are a systems architect with production experience, familiar with Agentic AI, ERP/management systems, permission systems, and audit compliance. Please design an AI agent integration plan for an enterprise management platform. The focus is not demonstrating "query data in natural language," but having agents work within safe boundaries that are verifiable, auditable, and rollback-able, and giving a judgment: which steps are worth using AI for, and which should stick to deterministic processes.

【Background】
The platform includes modules for customers, orders, finance, approvals, and reports; it already has unified authentication, an RBAC/ABAC permission system, operation logs, and message queues. Business users want to query data in natural language, generate report summaries, and initiate some business processes; later they also want to introduce automated fixing and self-healing operations capabilities. The system has high requirements for core transaction consistency, auditing, and permission isolation.

【Tasks】
1. Grade AI application scenarios by error cost, verifiability, and reversibility, and clarify which can execute automatically, which only provide suggestions, and which must have human approval;
2. Design the agent integration architecture, explaining the relationship among models, tool calls, permission checks, approval flows, auditing, and rollback, and whether the core transaction path is allowed to pass through AI synchronously;
3. Design agent identity and permissions: how to integrate with unified authentication, how to do least privilege, tool whitelists, short-lived credentials, and data isolation;
4. Explain latency and reliability plans: timeouts, async, streaming output, degradation, and how to fall back to traditional pages when AI is unavailable;
5. Analyze risks such as prompt injection, tool abuse, sensitive data leakage, and knowledge-base poisoning, and give protection and human confirmation mechanisms;
6. Design audit and explainability fields that record model/prompt versions, tool parameters, data basis, approval nodes, and final actions, and support issue replay;
7. Explain the boundaries of AI-assisted coding, automated fixing, and self-healing infrastructure: what can be automated, and what must go through tests, grayscale rollout, human approval, or rollback plans;
8. Give the minimum implementation roadmap, acceptance criteria, and key test cases, including prompt injection, unauthorized calls, duplicate execution, timeout degradation, and failure rollback.

Give a judgment first, then the plan; explain key flows with pseudocode or sequence diagrams, and don't just stay at the conceptual level.
```



In the end, studying management systems means learning not just a particular framework or trend, but the judgment to make reasonable trade-offs according to local conditions and the execution ability to quickly come up with solutions to hard problems. This mindset applies not only to the computer software industry but to every industry.
