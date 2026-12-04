# Joanne — zelfstandige praktijkapp, API contract

All endpoints same-origin JSON; failures `{error: string, code?: string}` with appropriate HTTP status. Dates `YYYY-MM-DD`, times `HH:mm`, timezone Europe/Amsterdam. Monetary values integer euro cents. IDs UUID. Core records persist in Cloudflare D1 (DB). No SARA integration or links.

## Public
- GET `/api/public/config`: `{practice:{name,address,postalCode,city,phone,email},services:Service[],bookingEnabled,bookingNotice,cancelHours,advanceDays}`
- GET `/api/public/availability?serviceId=...&from=YYYY-MM-DD&days=14`: `{days:[{date,slots:[{time,endTime}]}]}`
- POST `/api/public/bookings`: `{serviceId,date,startTime,client:{name,email,phone},idempotencyKey,website?:''}` -> `{appointment,manageToken,emailStatus}`
- GET `/api/public/appointment?token=...`: `{appointment,service,canChange,cancelHours}`
- PATCH `/api/public/appointment`: `{token,action:'cancel'|'move',date?,startTime?}` -> `{appointment}`
- POST `/api/public/waitlist`: `{name,email,phone,serviceId,preferredDays,consent:true}`

## Auth (root owns implementation)
- GET `/api/auth/session`: `{authenticated,user?,needsSetup}`
- POST `/api/auth/setup`: `{token,email,password,name}`
- POST `/api/auth/login`: `{email,password}`
- POST `/api/auth/logout`: `{}`
- POST `/api/auth/password`: `{currentPassword,newPassword}`
Cookie sessions HttpOnly. Admin APIs require session and same-origin mutation check. Frontend fetch with credentials same-origin. Public customers never see admin API data.

## Admin (all list endpoints return `{items:[]}`)
- GET/PUT `/api/admin/settings` => Settings below.
- GET/POST `/api/admin/services`; PATCH `/api/admin/services/:id`.
- GET/POST `/api/admin/clients`; GET/PATCH `/api/admin/clients/:id` (detail includes appointments/invoices).
- GET `/api/admin/appointments?from=...&to=...`; POST appointment `{clientId,serviceId,date,startTime,notes?,priceCents?}`; PATCH `/api/admin/appointments/:id` with mutable fields or status.
- GET/POST `/api/admin/closures`; DELETE `/api/admin/closures/:id`; create returns `{item,conflicts:Appointment[]}`; existing appointments MUST remain untouched. Kind `closed` or `extra`, dateFrom, dateTo (optional), startTime/endTime (null whole day), repeat `none|weekly|fortnightly`, weekday 0(Sun)..6, label.
- GET/POST `/api/admin/invoices`; POST body `{appointmentId?,clientId?,lines:[{description,quantity,unitPriceCents}],notes?}`. GET `/api/admin/invoices/:id` -> `{invoice,client,lines,payments}`.
- POST `/api/admin/invoices/:id/finalize` -> `{invoice}`; unique sequential invoice number, immutable snapshot; blocks if tax config unknown.
- POST `/api/admin/invoices/:id/payments` `{amountCents,method:'pin'|'cash'|'bank'|'online',date?,reference?}`.
- POST `/api/admin/invoices/:id/credit` `{reason}` full credit with linked original.
- GET `/api/admin/invoices/:id/pdf` root generates PDF from detail.
- POST `/api/admin/invoices/:id/send` root queues/sends PDF email.
- GET `/api/admin/overview?from=...&to=...` => `{invoicedCents,receivedCents,outstandingCents,expectedCents,appointmentCount,completedCount,cancelledCount,noShowCount,newClientCount,availableMinutes,bookedMinutes,byService:[{name,count,totalCents}],attention:[]}`.
- GET `/api/admin/export?type=clients|appointments|invoices&from=&to=` CSV response; GET `/api/admin/backup` all business records JSON.
- POST `/api/admin/import/clients` `{rows:[{name,email,phone,address,postalCode,city}]}`; POST `/api/admin/import/appointments` `{rows:[{clientName,email,phone,serviceId,date,startTime,durationMinutes,priceCents}]}`. Validate entire request first, transaction, report duplicates without silent merges. All-day imported occupied intervals may be entered via closures.
- GET `/api/admin/outbox` `{items}`; POST `/api/admin/outbox/:id/retry` root.

## Data
Service: `{id,name,description,durationMinutes,bufferMinutes,priceCents,active,onlineBookable,firstVisit,needsReview,sortOrder}`. Known public booking values: intake60min4250, vervolg45min4000. Deel price2750 but duration conflict, default20min with needsReview true and onlineBookable false; this is a draft awaiting owner verification. Nagelreparatie/massage not add without own config.
Client: `{id,name,email,phone,address,postalCode,city,notes,createdAt}`; notes practical only, no medical diagnosis input in first release.
Appointment: `{id,clientId,clientName,clientEmail,clientPhone,serviceId,serviceName,date,startTime,endTime,durationMinutes,bufferMinutes,priceCents,status:'scheduled'|'arrived'|'completed'|'cancelled'|'no_show',notes,source,createdAt}`.
Invoice: `{id,clientId,appointmentId,number,status:'draft'|'final'|'credited',issueDate,dueDate,subtotalCents,taxCents,totalCents,paidCents,outstandingCents,creditOf?,notes,...}`.
Settings: `{practice:{name,address,postalCode,city,phone,email,kvk,vatId,iban},weeklyHours:[{weekday:0..6,enabled,blocks:[{start,end}]}],bookingEnabled:false,scheduleConfirmed:false,existingAgendaConfirmed:false,bookingNotice,cancelHours:24,leadMinutes:120,advanceDays:90,invoicePrefix:'JB',invoiceNextNumber:1,paymentTermDays:14,taxMode:'unknown'|'vat'|'kor'|'exempt',vatRate:21,reminderHours:24,sendReminders:true}`.
Booking enable requires scheduleConfirmed + existingAgendaConfirmed + at least one valid online service. Weekly hours default Tue/Wed/Thu 09-12,13-17 clearly DRAFT, not live until confirmed. Allow owner save actual. Public unavailable message polite and has call link.

## Ownership
Backend agent owns `server/domain.js`, `server/schema.sql`, core tests `tests/domain.test.js`. Export `handleDomain(request,env,user)` => Response|null; `ensureSeed(env)` idempotently seeds business data only (schema migrated outside runtime); `getInvoiceDetail(env,id)`; pure availability helpers export as useful. Auth tables schema root appends later. Use `env.DB.prepare().bind().all/first/run`, `.batch()` for atomic operations; bookings must use transactional occupancy UNIQUE provider/date/minute records, prevent overlap between differently-starting slots and repeats. Domain enqueues notifications in outbox after successful mutation.
Public agent owns `src/PublicApp.jsx`, `src/public.css`, public SEO generation helper if needed. Admin agent owns `src/AdminApp.jsx`, `src/admin.css`. Root owns entry, shared api.js, package/build, Worker/auth/mail/PDF, infrastructure and integration tests. No agents commit/push/deploy or edit other agents' files. No third-party data or fabricated reviews.
