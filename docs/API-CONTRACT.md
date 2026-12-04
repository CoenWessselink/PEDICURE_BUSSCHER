# Joanne — zelfstandige praktijkapp, API contract

All endpoints same-origin JSON; failures `{error: string, code?: string}` with appropriate HTTP status. Dates `YYYY-MM-DD`, times `HH:mm`, timezone Europe/Amsterdam. Monetary values integer euro cents. IDs UUID. Core records persist in Cloudflare D1 (DB). No SARA integration or links.

## Public
- GET `/api/public/config`: `{practice:{name,address,postalCode,city,phone,email},services:Service[],bookingEnabled,bookingNotice,cancelHours,advanceDays}`
- GET `/api/public/availability?serviceId=...&from=YYYY-MM-DD&days=14`: `{days:[{date,slots:[{time,endTime}]}]}`
- POST `/api/public/bookings`: `{serviceId,date,startTime,client:{name,email,phone},idempotencyKey,website?:''}` -> `{appointment,manageToken,emailStatus}`
- GET `/api/public/appointment?token=...`: `{appointment,service,canChange,cancelHours}`
- PATCH `/api/public/appointment`: `{token,action:'cancel'|'move',date?,startTime?}` -> `{appointment}`
- POST `/api/public/waitlist`: `{name,email,phone,serviceId,preferredDays,consent:true}`

## Auth

- GET `/api/auth/session`: `{authenticated,user?,needsSetup,recoveryAvailable}`
- POST `/api/auth/setup`: `{token,email,password,name}`
- POST `/api/auth/login`: `{email,password}`
- POST `/api/auth/logout`: `{}`
- POST `/api/auth/password`: `{currentPassword,newPassword}`
- POST `/api/auth/forgot-password`: `{email}` → always HTTP 202 `{ok:true,message}` for a syntactically valid request within the IP rate limit. Does not disclose whether the address exists. Enqueues a link only when the owner matches and mail is configured.
- POST `/api/auth/reset-password`: `{token,newPassword}` → `{authenticated:true,user}` and a new secure session. A link expires after 30 minutes and can be consumed only once; existing sessions and other recovery links are revoked. Invalid/expired/used links return 400.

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
- GET `/api/admin/outbox` `{items,configured,provider}`. Items include `retryable` and `deliveryUncertain`; `sent` records provider acceptance, not delivery/read confirmation.
- POST `/api/admin/outbox/:id/retry` `{}`. Rejects sent, cancelled, in-flight and uncertain messages; the server validates current customer details and token before contacting the provider.
- POST `/api/admin/outbox/:id/reconcile` `{outcome:'accepted'|'not_sent',providerChecked:true,note:string}`. The note must contain 10–500 characters. Only an uncertain failed message can be reconciled, with an atomic update and audit entry. `not_sent` permits an explicit retry but does not send automatically.

## Change handling

Changing an appointment's customer revokes its previous personal link, even when date/time stay unchanged. Correcting a customer's contact details updates future scheduled/arrived appointments. A changed email revokes old links and pending notifications; completed/historical records and final invoice snapshots remain unchanged.

A draft linked to an appointment has a stored appointment basis. Relevant changes to customer, service, date/time, duration or price require explicit review/save before finalization. Cancelled or no-show treatment appointments cannot be finalized as performed treatment. Imported duration and price must be supplied explicitly; no current service default substitutes historical data.

Invoice sending uses the customer's current email address while retaining the final PDF snapshot. Concurrent clicks and accepted sends within 30 seconds reuse one send record. Uncertain previous attempts block creating another send until their status has been checked and recorded.

## Data
Service: `{id,name,description,durationMinutes,bufferMinutes,priceCents,active,onlineBookable,firstVisit,needsReview,sortOrder}`. Known public booking values: intake60min4250, vervolg45min4000. Deel price2750 but duration conflict, default20min with needsReview true and onlineBookable false; this is a draft awaiting owner verification. Nagelreparatie/massage not add without own config.
Client: `{id,name,email,phone,address,postalCode,city,notes,createdAt}`; notes practical only, no medical diagnosis input in first release.
Appointment: `{id,clientId,clientName,clientEmail,clientPhone,serviceId,serviceName,date,startTime,endTime,durationMinutes,bufferMinutes,priceCents,status:'scheduled'|'arrived'|'completed'|'cancelled'|'no_show',notes,source,createdAt}`.
Invoice: `{id,clientId,appointmentId,number,status:'draft'|'final'|'credited',issueDate,dueDate,subtotalCents,taxCents,totalCents,paidCents,outstandingCents,creditOf?,notes,...}`.
Settings: `{practice:{name,address,postalCode,city,phone,email,kvk,vatId,iban},weeklyHours:[{weekday:0..6,enabled,blocks:[{start,end}]}],bookingEnabled:false,scheduleConfirmed:false,existingAgendaConfirmed:false,bookingNotice,cancelHours:24,leadMinutes:120,advanceDays:90,invoicePrefix:'JB',invoiceNextNumber:1,paymentTermDays:14,taxMode:'unknown'|'vat'|'kor'|'exempt',vatRate:21,reminderHours:24,sendReminders:true}`.
Booking enable requires scheduleConfirmed + existingAgendaConfirmed + at least one valid online service. Weekly hours default Tue/Wed/Thu 09-12,13-17 clearly DRAFT, not live until confirmed. Allow owner save actual. Public unavailable message polite and has call link.

## Implementation

`handleDomain(request,env,user)` returns Response or null. `ensureSeed(env)` seeds business data idempotently; schema migrations run outside the request handler. D1 batches and unique occupied-minute records prevent overlapping appointments with different start times. Business mutations enqueue their notification in the same database transaction. Worker-level authentication and origin checks run before administration endpoints.
