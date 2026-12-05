# Software Requirement Specification: Campus Maintenance System


**Revision History**

| **Date**   | **Version** | **Description**                                                                                                                                     | **Author**                     |
|------------|-------------|-----------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------|
| 25/11/2026 | 1.0         | Initial Software Requirement Specification, produced in the requirements phase of the waterfall model, including Chapter 4 (Ethical Considerations) | Project group |

## Table of Contents

- [1. Introduction](#1-introduction)
  - [1.1. Purpose of the system](#11-purpose-of-the-system)
  - [1.2. Scope of the system](#12-scope-of-the-system)
  - [1.3. Objectives of the project](#13-objectives-of-the-project)
  - [1.4. Definitions, acronyms, and abbreviations](#14-definitions-acronyms-and-abbreviations)
- [2. Existing System](#2-existing-system)
  - [2.1. Organization of the Existing System](#21-organization-of-the-existing-system)
    - [2.1.1. Dormitories](#211-dormitories)
    - [2.1.2. Classrooms, laboratories, offices, and other campus areas](#212-classrooms-laboratories-offices-and-other-campus-areas)
  - [2.2. Identified Problems](#22-identified-problems)
    - [2.2.1. Scenarios (as-is)](#221-scenarios-as-is)
    - [2.2.2. Root cause analysis (5 Whys)](#222-root-cause-analysis-5-whys)
- [3. Proposed System](#3-proposed-system)
  - [3.1. Overview](#31-overview)
  - [3.2. Functional Requirements](#32-functional-requirements)
    - [3.2.1. User accounts and access](#321-user-accounts-and-access)
    - [3.2.2. Submitting and following requests (Student/Staff)](#322-submitting-and-following-requests-studentstaff)
    - [3.2.3. Reviewing and assigning requests (Administrator)](#323-reviewing-and-assigning-requests-administrator)
    - [3.2.4. Performing jobs (Maintenance Worker)](#324-performing-jobs-maintenance-worker)
    - [3.2.5. System-wide requirements](#325-system-wide-requirements)
  - [3.3. Nonfunctional requirements](#33-nonfunctional-requirements)
    - [3.3.1. Business rules qualifying FRs](#331-business-rules-qualifying-frs)
    - [3.3.2. User interface and human factors](#332-user-interface-and-human-factors)
    - [3.3.3. Documentation](#333-documentation)
    - [3.3.4. Hardware considerations](#334-hardware-considerations)
    - [3.3.5. Performance characteristics](#335-performance-characteristics)
    - [3.3.6. Error handling and extreme conditions](#336-error-handling-and-extreme-conditions)
    - [3.3.7. Quality issues](#337-quality-issues)
    - [3.3.8. System modifications](#338-system-modifications)
    - [3.3.9. Physical environment](#339-physical-environment)
    - [3.3.10. Security issues](#3310-security-issues)
    - [3.3.11. Resource issues](#3311-resource-issues)
    - [3.3.12. Ethical, privacy, and legal issues](#3312-ethical-privacy-and-legal-issues)
  - [3.4. System models](#34-system-models)
    - [3.4.1. Functional and process model](#341-functional-and-process-model)
    - [3.4.2. Logical model](#342-logical-model)
    - [3.4.3. Data model](#343-data-model)
    - [3.4.4. User interface](#344-user-interface)
- [4. Ethical Considerations](#4-ethical-considerations)
  - [4.1. Purpose and approach](#41-purpose-and-approach)
  - [4.2. Stakeholders and what is at stake](#42-stakeholders-and-what-is-at-stake)
  - [4.3. Ethical issues and how they are handled](#43-ethical-issues-and-how-they-are-handled)
  - [4.4. Limitations and open points](#44-limitations-and-open-points)
  - [4.5. Professional conduct of the project team](#45-professional-conduct-of-the-project-team)
  - [4.6. Ethics across the waterfall phases](#46-ethics-across-the-waterfall-phases)
  - [4.7. Coverage of the ACM Code](#47-coverage-of-the-acm-code)
- [5. References](#5-references)
- [Annex](#annex)
  - [Annex 1. Maintenance Request Form (proposed)](#annex-1-maintenance-request-form-proposed)

---

# 1. Introduction

## 1.1. Purpose of the system

The Campus Maintenance System (CMS) is a web application through which members of the campus community report maintenance problems such as leaking toilets, broken locks, missing water supply, faulty lights, damaged furniture, and network faults. An administrator reviews each report and assigns it to a maintenance worker, and the worker updates the status of the job until it is completed. Every step is recorded and visible to the people concerned.

The purpose of the system is to replace today's informal reporting (verbal complaints to dormitory proctors, or no reporting channel at all) with one official channel and one standard workflow. The important aspects of the system are:

- a single place to submit maintenance requests from anywhere on campus;

- a standard request form that requires the details a worker needs (title, description, category, and location);

- a clear status for each request (Submitted, Assigned, In Progress, Completed, Rejected, Cancelled), with a recorded history;

- role-based access for Students/Staff, Maintenance Workers, and Administrators.

This document is the Software Requirement Specification (SRS) of the system. It is written for the project supervisor, the project team, and anyone who will later design, build, or test the system.

## 1.2. Scope of the system

**In scope.** The system covers the whole campus: dormitories, classrooms, laboratories, offices, and other campus areas. It supports three roles (Student/Staff, Maintenance Worker, Administrator) and the following functions: user registration and login, submitting requests with an optional photo, tracking requests and their history, reviewing, assigning, rejecting, and reassigning requests, updating job status with notes, managing categories and buildings, and viewing summary counts of pending and completed work.

**Out of scope.** The system will not include a native mobile app, SMS or email notifications, AI-based diagnosis, inventory or spare-parts tracking, payments, chat between users, priority levels, or integration with university identity systems. These are listed as possible future work. The system also does not decide who is hired as a maintenance worker, how workers are paid, or how materials are purchased; these remain organizational matters outside the software.

**Limitations.** The system is accessed through a web browser, is available in English only, and needs a campus network or internet connection. Maintenance workers can use it only after an administrator creates an account for them.

**Development model.** The project follows the waterfall model, in which the phases are completed one after another: requirements, design, implementation, testing, and deployment and maintenance. This SRS is the output of the requirements phase. After it is approved by the supervisor, the requirements are treated as fixed, and any later change is made through a written change request that produces a new version of this document (see NFR-8.4 and Section 3.3.11).

## 1.3. Objectives of the project

**General objective.** To build a centralized web application where campus maintenance requests are submitted, assigned, tracked, and closed.

The specific objectives are:

- provide one place to submit and store maintenance requests, with required fields so that reports are complete;

- make the status and the responsible person of every request visible to the requester and the administrator;

- let administrators review, assign, reject, reassign, and monitor requests;

- let maintenance workers see their assigned jobs, update status, and add notes;

- keep a recorded history of every status change and assignment;

- provide basic summaries of pending and completed work;

- handle personal data, and the decisions made through the system, in line with the ACM Code of Ethics and Professional Conduct (Chapter 4).

## 1.4. Definitions, acronyms, and abbreviations

**Table 1.1. Definitions**

| **Term**           | **Description**                                                                                                                                                             |
|--------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Requester          | A Student or Staff member who submits a maintenance request.                                                                                                                |
| Request            | A report of one maintenance problem at one location, with a title, description, category, and status.                                                                       |
| Administrator      | A user who reviews requests, assigns them to workers, manages categories, buildings, and worker accounts, and views summaries.                                              |
| Maintenance Worker | A user who carries out repair jobs assigned to them and updates the status of those jobs.                                                                                   |
| Proctor            | The person in a dormitory to whom residents report problems in the existing system.                                                                                         |
| Dormitory          | A residential building for students; requests for dormitories require a floor and a room or dorm number.                                                                    |
| Status             | The stage of a request: Submitted, Assigned, In Progress, Completed, Rejected, or Cancelled.                                                                                |
| Category           | The type of problem: Plumbing/Water, Electrical, Furniture, Doors and Locks, Network/Internet, or Other.                                                                    |
| Location           | Campus area, building (name or block number), floor, and room or dorm number where the problem is.                                                                          |
| Status history     | The recorded list of status changes of a request, with who made each change and when.                                                                                       |
| Waterfall model    | A development process in which requirements, design, implementation, testing, and deployment follow one another in order.                                                   |
| Personal data      | Information about an identifiable person. In CMS this is the full name, email address, phone number, and anything about a person that appears in a request text or a photo. |
| ACM Code           | The ACM Code of Ethics and Professional Conduct, which the course requires students to follow (see Chapter 4).                                                              |

**Table 1.2. Acronyms and abbreviations**

| **Abbreviation** | **Meaning**                            |
|------------------|----------------------------------------|
| *CMS*            | Campus Maintenance System              |
| *SRS*            | Software Requirement Specification     |
| *FR*             | Functional Requirement                 |
| *NFR*            | Nonfunctional Requirement              |
| *DFD*            | Data Flow Diagram                      |
| *ER*             | Entity-Relationship (diagram)          |
| *UI*             | User Interface                         |
| *ID*             | Identifier                             |
| *FK*             | Foreign Key                            |
| *JPEG, PNG*      | Image file formats accepted for photos |
| *HTTPS*          | Secure web communication protocol      |
| *ACM*            | Association for Computing Machinery    |
| *WCAG*           | Web Content Accessibility Guidelines   |

# 2. Existing System

Maintenance problems on campus are handled informally. There is no dedicated maintenance unit with a defined request process that students and staff can use. In the dormitories, residents report problems to their dormitory proctor, who then brings in maintenance workers. Based on our understanding, these workers are called as needed and do not appear to be a dedicated full-time campus team; we plan to confirm this with the people concerned. Outside the dormitories, in classrooms, laboratories, and offices, there is usually no reporting system at all, and people tell whoever they think can help.

This chapter describes the existing system at a high level and the problems found. It was prepared from the group's own experience as residents and users of the campus and from the analysis in the project proposal. The functional requirements in Chapter 3 are traceable to the problems identified in Section 2.2.

## 2.1. Organization of the Existing System

### 2.1.1. Dormitories

In a dormitory, a resident who notices a problem reports it verbally to the proctor. The proctor takes the complaint and is expected to arrange for maintenance workers to come and repair it. No form, logbook, or other record was identified; a complaint exists only in the memory of the people who were told. The roles in the dormitory process are described in Table 2.1.

**Table 2.1. Roles in the dormitory maintenance process**

| **No** | **Role / Actor**   | **Description / Responsibility**                                                                                                                        |
|--------|--------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1      | Resident (student) | Notices the problem and reports it verbally to the proctor. Waits for the problem to be fixed and re-reports it if nothing happens.                     |
| 2      | Dormitory proctor  | Receives complaints from residents and brings maintenance workers to repair the problem. Does not keep a shared record of complaints or their progress. |
| 3      | Maintenance worker | Repairs the problem when brought by the proctor. Appears to be called as needed and not to belong to a dedicated campus maintenance team.               |

**Business rules (as observed).** No formal rules were identified. In practice, residents report only through the proctor, there is no required information for a report, no rule for how quickly a complaint must be handled, and no rule for deciding which complaint is handled first.

### 2.1.2. Classrooms, laboratories, offices, and other campus areas

Outside the dormitories there is usually no reporting channel. A student, instructor, or staff member who finds a broken item reports it informally, in person, by phone, or by an informal message, to a person they think can help. Who receives the report depends on who the reporter knows, so the process is different every time. The actors are described in Table 2.2.

**Table 2.2. Roles outside the dormitories**

| **No** | **Role / Actor**                     | **Description / Responsibility**                                                                                   |
|--------|--------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| 1      | Student, instructor, or staff member | Notices the problem and tells someone they think can help. Cannot see whether anything was done.                   |
| 2      | Person approached informally         | Varies from case to case. May pass the message on, or may not. No defined responsibility for maintenance requests. |
| 3      | Maintenance worker                   | Repairs the problem if the message reaches them.                                                                   |

## 2.2. Identified Problems

The following problems were identified in the existing system. Each has an identifier so that the functional requirements in Section 3.2 can refer to it.

**Table 2.3. Identified problems**

| **ID** | **Problem**                   | **Description**                                                                                                                         |
|--------|-------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| P1     | No official reporting channel | Reports are made verbally, by phone, or by informal messages. In dormitories the only channel is the proctor; elsewhere there is none.  |
| P2     | Incomplete reports            | There is no standard form, so details such as exact location and a clear description are often missing.                                 |
| P3     | No record or tracking         | There is no single record of what was reported, by whom, and whether it was fixed. Repeated or recurring problems cannot be identified. |
| P4     | No accountability             | No one is clearly responsible for each report. Complaints are often taken and nothing is done.                                          |
| P5     | Delays                        | Repairs sometimes take too long, and problems such as leaking toilets or water shortages return or continue.                            |
| P6     | No visibility                 | Requesters cannot see the status of a report, and administrators cannot see the full list of pending work.                              |
| P7     | No assignment structure       | Workers are called as needed; there is no list of pending jobs, no assignment to a named worker, and no record of who did what.         |

### 2.2.1. Scenarios (as-is)

The scenarios below are based on problems experienced in the dormitories. They are described in general terms, and no figures are given because none were measured.

**Scenario 1: Leaking toilet.** A resident finds that the toilet in the dormitory is leaking. The resident tells the proctor verbally. The proctor takes the complaint, but in many cases no worker comes. The resident reports again later. Nothing records how many times it was reported or how long it has been waiting, so the leak continues or returns. (P1, P3, P4, P5)

**Scenario 2: Broken lock.** The lock of a dormitory room is broken. The resident reports it to the proctor. Because there is no record or responsible person, the repair depends on the proctor remembering it and finding a worker. Meanwhile the room cannot be secured. (P3, P4, P5, P7)

**Scenario 3: Water not available.** Water is often not available in the dormitory, and residents are forced to shower only about once a week. Residents tell the proctor, but there is no shared record showing that the problem is repeated and affects many residents, and no one is shown to be responsible for following it up. (P3, P4, P6)

**Scenario 4: Problem in a classroom or laboratory.** A member of staff finds a broken projector or chair in a classroom. There is no reporting channel, so the person tells someone they know. The message may not reach anyone who can act, and the person never learns the result. (P1, P2, P6)

### 2.2.2. Root cause analysis (5 Whys)

To go beyond the visible complaints, the 5 Whys technique was applied. The problem statement is: maintenance requests are incomplete, duplicated, delayed, or lost before a worker is assigned.

**Table 2.4. 5 Whys analysis**

| **Why** | **Question**                                               | **Answer**                                                                                                                                               |
|---------|------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1       | Why are requests incomplete, duplicated, delayed, or lost? | Because reports arrive through verbal messages, calls, and informal chats.                                                                               |
| 2       | Why are reports made that way?                             | Because there is no official single channel for reporting.                                                                                               |
| 3       | Why is there no single channel?                            | Because there is no standard form, so details like location and description go missing, and there is no shared record to notice duplicates or follow up. |
| 4       | Why is there no standard form and shared record?           | Because the process was never formalized and depends on who the reporter knows.                                                                          |
| 5       | Why was it never formalized?                               | Because no one owns a centralized request process with a defined workflow.                                                                               |

**Root cause:** the absence of a centralized request-management system and a standardized workflow. The problem is therefore not careless people or slow workers. Incomplete reports follow from the lack of a standard form, duplicates from the lack of a shared record, and delays from the lack of a clear owner and queue.

This analysis is based on the group's understanding of the current process. We plan to confirm it with maintenance staff, administrators, and students and to update it if they show something different.

# 3. Proposed System

## 3.1. Overview

The proposed system is the Campus Maintenance System, a centralized web application that gives the campus one official channel for maintenance requests and one standard workflow for handling them. A requester submits a request through a standard form. An administrator reviews it and either assigns it to one maintenance worker or rejects it with a reason. The worker starts the job and marks it completed. Every status change is recorded with the time and the person who made it.

The system has three kinds of users, described in Table 3.1, and a request moves through the statuses in Table 3.2.

**Table 3.1. User roles**

| **Role**           | **What the user can do**                                                                                                                                        |
|--------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Student / Staff    | Register, log in, submit requests, follow own requests and their history, and edit or cancel a request while it is Submitted.                                   |
| Maintenance Worker | Log in, see assigned jobs, start and complete jobs, and add notes.                                                                                              |
| Administrator      | Log in, see all requests, filter and search, assign, reject, and reassign requests, manage worker accounts, categories, and buildings, and view summary counts. |

**Table 3.2. Request statuses**

| **Status**  | **Meaning**                                                        | **Set by**                         |
|-------------|--------------------------------------------------------------------|------------------------------------|
| Submitted   | The request was created and waits for the administrator.           | System, when the requester submits |
| Assigned    | The request was given to one maintenance worker.                   | Administrator                      |
| In Progress | The worker has started the job.                                    | Assigned worker                    |
| Completed   | The worker finished the repair.                                    | Assigned worker                    |
| Rejected    | The administrator found the request invalid and gave a reason.     | Administrator                      |
| Cancelled   | The requester withdrew the request before the administrator acted. | Requester                          |

## 3.2. Functional Requirements

The functional requirements are numbered FR1 to FR27. The last column shows which problem of Section 2.2 each requirement answers. Each requirement lists its data completely, so that it can be designed and tested without guessing.

### 3.2.1. User accounts and access

| **ID** | **Requirement**                                                                                                                                                                                                                                         | **Traces to** |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| FR1    | The system shall allow a visitor to register as a Student/Staff user by entering a full name, an institutional email address, and a password.                                                                                                           | P3            |
| FR2    | The system shall reject a registration if any of the three fields is empty, if the email address is not in the institutional email domain configured by the administrator, or if the email address is already registered, and shall display the reason. | P3            |
| FR3    | The system shall allow a registered user to log in with email address and password and shall then show the home page of the user's role (Student/Staff, Maintenance Worker, or Administrator).                                                          | P4            |
| FR4    | The system shall allow a logged-in user to log out.                                                                                                                                                                                                     | P4            |
| FR5    | The system shall allow an Administrator to create a Maintenance Worker account by entering the worker's full name, email address, phone number, and an initial password.                                                                                | P7            |
| FR6    | The system shall allow an Administrator to deactivate a Maintenance Worker account. A deactivated worker cannot log in and cannot be assigned new requests.                                                                                             | P7            |

### 3.2.2. Submitting and following requests (Student/Staff)

| **ID** | **Requirement**                                                                                                                                                                                                                                                                                                                                                               | **Traces to** |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| FR7    | The system shall allow a logged-in Student/Staff user to submit a maintenance request by entering: a title (1 to 100 characters), a description (1 to 1000 characters), a category (Plumbing/Water, Electrical, Furniture, Doors and Locks, Network/Internet, or Other), and a location made of campus area, building (name or block number), floor, and room or dorm number. | P1, P2        |
| FR8    | The system shall require the floor and the room or dorm number when the selected building is a dormitory. For other buildings these two fields are optional.                                                                                                                                                                                                                  | P2            |
| FR9    | The system shall allow the requester to attach one optional photo to a request. The photo shall be a JPEG or PNG file of at most 5 MB.                                                                                                                                                                                                                                        | P2            |
| FR10   | If a required field is missing or the photo is not valid, the system shall not save the request, shall display a message naming each field to correct, and shall keep the data already entered.                                                                                                                                                                               | P2            |
| FR11   | When a request is saved, the system shall give it a unique request ID, set its status to Submitted, record the requester and the date and time of submission, and show a confirmation that includes the request ID.                                                                                                                                                           | P3            |
| FR12   | The system shall show a requester a list of the requester's own requests with request ID, title, category, building, status, and submission date, newest first.                                                                                                                                                                                                               | P6            |
| FR13   | The system shall show a requester the details of an own request: all submitted data, the current status, the name of the assigned worker (if any), the rejection reason (if rejected), the worker's notes, and the status history (each status with its date and time).                                                                                                       | P6            |
| FR14   | The system shall allow a requester to edit the title, description, category, location, or photo of an own request, or to cancel it, only while its status is Submitted.                                                                                                                                                                                                       | P2, P6        |

### 3.2.3. Reviewing and assigning requests (Administrator)

| **ID** | **Requirement**                                                                                                                                                                                                                                                                                        | **Traces to** |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| FR15   | The system shall show an Administrator the list of all requests with request ID, title, category, building, requester name, status, assigned worker (if any), and submission date.                                                                                                                     | P6            |
| FR16   | The system shall allow an Administrator to filter the list by status, category, building, and submission date range, and to search by request ID or by words in the title.                                                                                                                             | P3, P6        |
| FR17   | The system shall allow an Administrator to assign a request whose status is Submitted to one active Maintenance Worker. The status then becomes Assigned.                                                                                                                                              | P4, P5, P7    |
| FR18   | The system shall allow an Administrator to reject a request whose status is Submitted by entering a reason of at least 10 characters. The status then becomes Rejected, and the requester can see the reason.                                                                                          | P4            |
| FR19   | The system shall allow an Administrator to reassign a request whose status is Assigned or In Progress to a different active Maintenance Worker. The status then becomes Assigned, and the system shall keep a record of the previous worker, the new worker, the administrator, and the date and time. | P4, P5        |
| FR20   | The system shall allow an Administrator to add, edit, and deactivate categories, campus areas, and buildings (name or block number, and whether the building is a dormitory). A deactivated item cannot be chosen in new requests but remains on existing ones.                                        | P2            |
| FR21   | The system shall show an Administrator summary counts: the number of requests in each status, the number of requests in each category, the total number of pending requests (Submitted, Assigned, and In Progress), and the total number of Completed requests.                                        | P6            |

### 3.2.4. Performing jobs (Maintenance Worker)

| **ID** | **Requirement**                                                                                                                                                                                                                              | **Traces to** |
|--------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| FR22   | The system shall show a Maintenance Worker the list of requests currently assigned to that worker with request ID, title, category, location, status, and assignment date.                                                                   | P7            |
| FR23   | The system shall allow the assigned worker to change the status of a request from Assigned to In Progress.                                                                                                                                   | P5            |
| FR24   | The system shall allow the assigned worker to change the status of a request from In Progress to Completed.                                                                                                                                  | P5            |
| FR25   | The system shall allow the assigned worker to add a note of 1 to 500 characters to a request while its status is Assigned or In Progress. The note is shown with the author and the date and time to the requester and to the administrator. | P6            |

### 3.2.5. System-wide requirements

| **ID** | **Requirement**                                                                                                                                       | **Traces to** |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| FR26   | The system shall record every status change with the request ID, the old status, the new status, the user who made the change, and the date and time. | P3, P4        |
| FR27   | The system shall accept only the status changes listed in Table 3.6 and shall reject every other status change.                                       | P4            |

## 3.3. Nonfunctional requirements

Each nonfunctional requirement below has a unique identifier and, where a quantity applies, a measurable value. The values were chosen as reasonable targets for a campus web application of this size and are to be confirmed during design.

### 3.3.1. Business rules qualifying FRs

| **ID**  | **Requirement**                                                                                                                                                      |
|---------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-1.1 | Every request shall belong to exactly one category and one location.                                                                                                 |
| NFR-1.2 | A request shall be assigned to exactly one Maintenance Worker at a time.                                                                                             |
| NFR-1.3 | Only an Administrator shall assign, reassign, or reject requests.                                                                                                    |
| NFR-1.4 | Only the assigned worker shall change the status of a request to In Progress or Completed.                                                                           |
| NFR-1.5 | A requester shall edit or cancel a request only while its status is Submitted.                                                                                       |
| NFR-1.6 | A request whose status is Completed, Rejected, or Cancelled shall not be changed any more.                                                                           |
| NFR-1.7 | A Student/Staff user shall see only own requests, a Maintenance Worker shall see only requests assigned to that worker, and an Administrator shall see all requests. |
| NFR-1.8 | A rejection shall always carry a reason of at least 10 characters.                                                                                                   |
| NFR-1.9 | A user shall register only with an email address from the institutional domain configured by the administrator.                                                      |

### 3.3.2. User interface and human factors

| **ID**  | **Requirement**                                                                                                  |
|---------|------------------------------------------------------------------------------------------------------------------|
| NFR-2.1 | Users shall access the system with a web browser; no software installation shall be needed on the user's device. |
| NFR-2.2 | Users shall be able to issue commands by mouse or touch screen, using menus, buttons, and forms.                 |
| NFR-2.3 | The interface shall be in English.                                                                               |
| NFR-2.4 | The pages shall be usable on screens at least 360 pixels wide, so that they work on phone browsers.              |
| NFR-2.5 | Every error message shall be in plain language and shall state which field or action must be corrected.          |
| NFR-2.6 | The status of a request shall always be shown as a text label, not by color alone.                               |

### 3.3.3. Documentation

| **ID**  | **Requirement**                                                                                        |
|---------|--------------------------------------------------------------------------------------------------------|
| NFR-3.1 | Each phase of the waterfall model shall be documented with a version number.                           |
| NFR-3.2 | A short user guide shall be provided for each role (Student/Staff, Maintenance Worker, Administrator). |
| NFR-3.3 | The design and test documents shall refer to the FR and NFR identifiers of this document.              |

### 3.3.4. Hardware considerations

| **ID**  | **Requirement**                                                                                                     |
|---------|---------------------------------------------------------------------------------------------------------------------|
| NFR-4.1 | The client device shall be any computer, tablet, or phone with a current web browser (NFR-10.9 lists the browsers). |
| NFR-4.2 | The server shall be a single machine able to run the web server and the database for up to 100 concurrent users.    |

### 3.3.5. Performance characteristics

| **ID**  | **Requirement**                                                                                                                                                     |
|---------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-5.1 | At least 95% of page requests (lists, details, and forms) shall be completed within 3 seconds with up to 100 concurrent users.                                      |
| NFR-5.2 | The system shall support at least 100 concurrent logged-in users.                                                                                                   |
| NFR-5.3 | Lists of requests shall show at most 20 requests per page.                                                                                                          |
| NFR-5.4 | Uploading a photo of up to 5 MB shall complete within 15 seconds on a connection of 5 Mbps.                                                                         |
| NFR-5.5 | The system shall be available at least 95% of the time between 08:00 and 17:00, Monday to Friday, excluding planned maintenance announced at least 24 hours before. |

### 3.3.6. Error handling and extreme conditions

| **ID**  | **Requirement**                                                                                                                                                                                                             |
|---------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-6.1 | When validation fails, the system shall keep the data the user entered and show the error beside the field concerned.                                                                                                       |
| NFR-6.2 | If the database is not available, the system shall show a message that the service is temporarily unavailable within 10 seconds and shall not show partial or old data.                                                     |
| NFR-6.3 | If a photo cannot be stored, the system shall not save the request, shall tell the user, and shall allow the user to try again.                                                                                             |
| NFR-6.4 | If two administrators act on the same request at about the same time, the system shall apply the action received last, shall record both actions in the history, and shall show the second administrator the current state. |
| NFR-6.5 | If a user tries an action that the user's role does not allow, the system shall refuse it and show the message "You do not have permission for this action".                                                                |
| NFR-6.6 | When the number of users goes above 100, the system may respond more slowly but shall not lose or corrupt any request.                                                                                                      |

### 3.3.7. Quality issues

| **ID**  | **Requirement**                                                                                                                                                   |
|---------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-7.1 | Usability: at least 8 out of 10 first-time test users shall submit a request within 3 minutes without help or training.                                           |
| NFR-7.2 | Reliability: every request that the system confirms shall be stored; no confirmed request shall be lost.                                                          |
| NFR-7.3 | Backup: the database shall be backed up at least once every 24 hours.                                                                                             |
| NFR-7.4 | Maintainability: the system shall be built in three separate layers (user interface, application logic, and data storage).                                        |
| NFR-7.5 | Testability: every functional requirement shall have at least one test case, covering unit, integration, role-authorization, full-lifecycle, and usability tests. |

### 3.3.8. System modifications

| **ID**  | **Requirement**                                                                                                                                                                                                   |
|---------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-8.1 | An Administrator shall be able to change categories, campus areas, and buildings without any change to the program code (FR20).                                                                                   |
| NFR-8.2 | The set of statuses is fixed; adding a status requires a change request.                                                                                                                                          |
| NFR-8.3 | The design shall not prevent later additions listed as future work: notifications, priority levels, requester feedback, charts of request trends, QR codes on rooms to fill in the location, and a mobile app.    |
| NFR-8.4 | After this SRS is approved, any change to a requirement shall be made through a written change request approved by the project group and the supervisor, and shall produce a new version number of this document. |

### 3.3.9. Physical environment

| **ID**  | **Requirement**                                                                                                                                     |
|---------|-----------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-9.1 | The server shall be installed in a place with continuous power and network connection, such as a campus server room or an approved hosting service. |
| NFR-9.2 | Users shall reach the system from the dormitories, classrooms, laboratories, and offices over the campus network or the internet.                   |

### 3.3.10. Security issues

| **ID**   | **Requirement**                                                                                             |
|----------|-------------------------------------------------------------------------------------------------------------|
| NFR-10.1 | Every user except a visitor registering or logging in shall be authenticated before using the system.       |
| NFR-10.2 | Roles shall be checked on the server for every protected action, not only in the user interface.            |
| NFR-10.3 | Passwords shall have at least 8 characters and shall be stored only as salted hashes.                       |
| NFR-10.4 | A session shall end after 30 minutes without activity.                                                      |
| NFR-10.5 | An account shall be locked for 15 minutes after 5 failed login attempts in a row.                           |
| NFR-10.6 | All input shall be validated on the server before it is saved.                                              |
| NFR-10.7 | Uploaded files shall be checked for type (JPEG or PNG) and size (at most 5 MB) on the server.               |
| NFR-10.8 | When the system is deployed beyond a local demonstration, it shall be accessed over HTTPS.                  |
| NFR-10.9 | The system shall work on the current versions of Chrome, Firefox, and Edge, including their phone versions. |

### 3.3.11. Resource issues

| **ID**   | **Requirement**                                                                                                                                                                                                           |
|----------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-11.1 | The system shall be developed by the project group within one semester.                                                                                                                                                   |
| NFR-11.2 | Only free or open-source tools shall be used, so that no license cost arises.                                                                                                                                             |
| NFR-11.3 | The proposed technology is a browser front end (React or HTML, CSS, and JavaScript), a Node.js and Express back end, and a relational database (MySQL or SQLite). These are proposals and may change in the design phase. |

**Table 3.3. Waterfall phases of the project**

| **Phase**                      | **Main output**                                     | **Status**    |
|--------------------------------|-----------------------------------------------------|---------------|
| 1\. Requirements               | Software Requirement Specification (this document)  | Current phase |
| 2\. Design                     | Architecture, database design, and interface design | Next          |
| 3\. Implementation             | Working source code                                 | Later         |
| 4\. Testing                    | Test plan, test results, and corrected code         | Later         |
| 5\. Deployment and maintenance | Installed system and user guides                    | Later         |

### 3.3.12. Ethical, privacy, and legal issues

These requirements come from the ethical analysis in Chapter 4, which is based on the ACM Code of Ethics and Professional Conduct. They are written as nonfunctional requirements so that they can be designed and tested like the others. The ACM principle behind each one is given in brackets.

| **ID**    | **Requirement**                                                                                                                                                                                                                                                                                                                                                                    |
|-----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-12.1  | The system shall collect only these personal data: full name, institutional email address, password (stored as a hash), and phone number (required for a Maintenance Worker, optional for other users). It shall not collect national ID numbers, home addresses, the location of the device, or contact lists. (ACM 1.6)                                                          |
| NFR-12.2  | Before an account is created, the registration screen shall show a privacy notice that states which data is collected, why, who can see it, and for how long it is kept (NFR-12.6). The user shall tick a box to accept it; without this, no account shall be created. (ACM 1.6)                                                                                                   |
| NFR-12.3  | A Maintenance Worker shall see only the request data listed in FR22 and FR25 and shall not see the requester's email address or phone number. A requester shall see the assigned worker's name but not the worker's phone number or email address. Only an Administrator shall see the requester's name and email address together with the request. (ACM 1.6, 1.7)                |
| NFR-12.4  | The New Request screen shall advise the requester to photograph only the damaged item and not to show people's faces or private belongings. A stored photo shall be available only to a logged-in user who is allowed to see the request (NFR-1.7); a request for the photo without login or permission shall be refused. (ACM 1.2, 1.6)                                           |
| NFR-12.5  | Beside the description and note fields, the system shall show a reminder to describe the problem and not to name or accuse people or enter other people's personal data. An Administrator may reject a request that breaks this rule and shall give the reason (FR18). (ACM 1.2, 2.1)                                                                                              |
| NFR-12.6  | A closed request (Completed, Rejected, or Cancelled) shall be kept with its status history for 2 years. After that, its photo shall be deleted and the requester's name replaced by "Former user". The privacy notice shall state this period. The period is a proposed value, to be confirmed with the university in the design phase. (ACM 1.6)                                  |
| NFR-12.7  | A user shall be able to ask the Administrator, through the contact shown by NFR-12.10, to correct personal data or to delete the account. The Administrator shall complete the request within 7 days. On deletion, the user's name on requests already submitted shall be replaced by "Former user", so that the repair records are kept without identifying the person. (ACM 1.6) |
| NFR-12.8  | Personal data shall be used only to run CMS and shall not be given to any person or system outside the university. The system shall not rank, score, or evaluate individual users; the summary counts (FR21) shall be by status and category only. (ACM 1.6, 1.2)                                                                                                                  |
| NFR-12.9  | The database and the stored photos, which contain personal data, shall be hosted on a server located in Ethiopia (see NFR-9.1), as the Personal Data Protection Proclamation No. 1321/2024 requires for personal data collected in the country. (ACM 2.3)                                                                                                                          |
| NFR-12.10 | Every page shall show a contact address of the Administrator for complaints about a decision or about the system. The Administrator shall answer a complaint within 5 working days. A requester whose request was rejected may submit a new request. (ACM 1.4)                                                                                                                     |
| NFR-12.11 | Every form field shall have a visible text label, every function shall be usable with the keyboard alone, and text shall have a contrast ratio of at least 4.5 to 1 against its background (the level AA minimum of WCAG). This adds to NFR-2.4 and NFR-2.6. (ACM 1.4)                                                                                                             |
| NFR-12.12 | The home page and the New Request screen shall state that CMS is not for emergencies, and that danger to people (fire, flooding, risk of electric shock, injury) shall be reported at once to the campus security office or the dormitory proctor, by phone or in person. The system shall not promise a repair time. (ACM 1.2, 1.3)                                               |
| NFR-12.13 | The system shall record every Administrator action (assign, reject, reassign, create or deactivate a worker account, and change a category, campus area, or building) with the Administrator, the action, and the date and time, and keep the record for at least 2 years. No user shall be able to edit or delete the record. This adds to FR19 and FR26. (ACM 1.3)               |
| NFR-12.14 | If the Administrator confirms that personal data was accessed without authorization, the Administrator shall inform every affected user within 72 hours of the confirmation, stating which data was involved and what the user should do, for example change the password. (ACM 2.9)                                                                                               |
| NFR-12.15 | Every library, font, icon, and image used in the system shall be free for the intended use, and the name, author, and licence of each shall be listed in the final documentation. This adds to NFR-11.2. (ACM 1.5)                                                                                                                                                                 |

## 3.4. System models

### 3.4.1. Functional and process model

#### 3.4.1.1. Functional decomposition

Figure 3.1 shows the system divided into five functional modules and their functions.

*Figure 3.1. Functional decomposition of the Campus Maintenance System (diagram omitted; see the .docx)*

#### 3.4.1.2. DFDs

Figure 3.2 is the context diagram (level 0). It shows the system as one process with its three external entities. Figure 3.3 is the level 1 DFD, which divides the system into six processes and five data stores.

*Figure 3.2. Context diagram (DFD level 0) (diagram omitted; see the .docx)*

*Figure 3.3. DFD level 1 (diagram omitted; see the .docx)*

#### 3.4.1.3. Use case model

Figure 3.4 shows the use cases of each actor. Table 3.4 relates the use cases to the functional requirements.

*Figure 3.4. Use case diagram (diagram omitted; see the .docx)*

**Table 3.4. Use cases and functional requirements**

| **Actor**          | **Use case**                          | **FR**       |
|--------------------|---------------------------------------|--------------|
| All users          | Log in / Log out                      | FR3, FR4     |
| Student / Staff    | Register                              | FR1, FR2     |
| Student / Staff    | Submit request (with optional photo)  | FR7 to FR11  |
| Student / Staff    | View own requests and status history  | FR12, FR13   |
| Student / Staff    | Edit / cancel own request             | FR14         |
| Administrator      | Create / deactivate worker account    | FR5, FR6     |
| Administrator      | View all requests; filter and search  | FR15, FR16   |
| Administrator      | Assign, reject, and reassign requests | FR17 to FR19 |
| Administrator      | Manage categories and buildings       | FR20         |
| Administrator      | View summary counts                   | FR21         |
| Maintenance Worker | View assigned jobs                    | FR22         |
| Maintenance Worker | Start and complete job                | FR23, FR24   |
| Maintenance Worker | Add note                              | FR25         |

### 3.4.2. Logical model

#### 3.4.2.1. Identified business rules

**Table 3.5. Business rules**

| **ID** | **Business rule**                                                                            | **Source**            |
|--------|----------------------------------------------------------------------------------------------|-----------------------|
| BR1    | A request has one category and one location, and is handled by at most one worker at a time. | NFR-1.1, NFR-1.2      |
| BR2    | Only the Administrator decides who works on a request or whether a request is rejected.      | NFR-1.3, FR17 to FR19 |
| BR3    | Only the assigned worker moves a request to In Progress or Completed.                        | NFR-1.4               |
| BR4    | A requester may change or cancel a request only before the administrator has acted on it.    | NFR-1.5, FR14         |
| BR5    | A finished request (Completed, Rejected, or Cancelled) is closed and cannot be changed.      | NFR-1.6               |
| BR6    | Each user sees only the requests that concern that user; the Administrator sees all.         | NFR-1.7               |
| BR7    | Every rejection has a reason of at least 10 characters.                                      | NFR-1.8, FR18         |
| BR8    | Dormitory requests need the floor and the room or dorm number.                               | FR8                   |
| BR9    | Every status change is recorded with who made it and when.                                   | FR26                  |

#### 3.4.2.2. Logic model

The life of a request is shown as a state-transition diagram in Figure 3.5, and the allowed changes are listed as a decision table in Table 3.6. The rules of the two most important processes are written in structured English below.

*Figure 3.5. State-transition diagram of a request (diagram omitted; see the .docx)*

**Table 3.6. Decision table of allowed status changes**

| **No** | **Action**       | **Who**           | **Current status**      | **Condition**                         | **New status** |
|--------|------------------|-------------------|-------------------------|---------------------------------------|----------------|
| 1      | Submit           | Student/Staff     | (none)                  | All required data valid               | Submitted      |
| 2      | Cancel           | Requester (owner) | Submitted               | None                                  | Cancelled      |
| 3      | Assign           | Administrator     | Submitted               | An active worker is selected          | Assigned       |
| 4      | Reject           | Administrator     | Submitted               | Reason of at least 10 characters      | Rejected       |
| 5      | Reassign         | Administrator     | Assigned or In Progress | A different active worker is selected | Assigned       |
| 6      | Start job        | Assigned worker   | Assigned                | None                                  | In Progress    |
| 7      | Complete job     | Assigned worker   | In Progress             | None                                  | Completed      |
| 8      | Any other change | Anyone            | Any                     | Not listed above                      | Refused        |

**Structured English 1. Submit request**

> SUBMIT REQUEST
>
> IF user is not logged in as Student/Staff THEN refuse
>
> IF title, description, category, or building is empty THEN reject and list the missing fields
>
> IF building is a dormitory AND (floor is empty OR room number is empty) THEN reject
>
> IF photo is attached AND (type is not JPEG/PNG OR size \> 5 MB) THEN reject
>
> OTHERWISE
>
> create request with new request ID, status = Submitted, requester, date and time
>
> write status-history record (none -\> Submitted)
>
> show confirmation with the request ID

**Structured English 2. Assign request**

> ASSIGN REQUEST
>
> IF user is not an Administrator THEN refuse
>
> IF request status is not Submitted THEN refuse
>
> IF selected worker is not an active Maintenance Worker THEN reject
>
> OTHERWISE
>
> create assignment record (request, worker, administrator, date and time, current)
>
> set request status = Assigned
>
> write status-history record (Submitted -\> Assigned)
>
> show the request in the worker's list of jobs

### 3.4.3. Data model

Figure 3.6 shows the entities of the system and their relationships. The attributes of each entity are listed in Tables 3.8 to 3.13. Underlined attributes in the figure are primary keys.

*Figure 3.6. Entity-relationship diagram (diagram omitted; see the .docx)*

**Table 3.7. Relationships**

| **Entity A** | **Relationship**   | **Entity B**   | **Cardinality**                                  |
|--------------|--------------------|----------------|--------------------------------------------------|
| USER         | submits            | REQUEST        | one user to many requests                        |
| CATEGORY     | classifies         | REQUEST        | one category to many requests                    |
| BUILDING     | is the location of | REQUEST        | one building to many requests                    |
| REQUEST      | has                | ASSIGNMENT     | one request to many assignments (one is current) |
| USER         | works on           | ASSIGNMENT     | one worker to many assignments                   |
| REQUEST      | logs               | STATUS_HISTORY | one request to many history records              |
| REQUEST      | has                | NOTE           | one request to many notes                        |
| USER         | writes             | NOTE           | one user to many notes                           |

**Table 3.8. USER**

| **Attribute** | **Type**   | **Description**                                     |
|---------------|------------|-----------------------------------------------------|
| user_id (PK)  | Integer    | Unique identifier of the user                       |
| full_name     | Text (100) | Full name                                           |
| email         | Text (150) | Email address; unique; used to log in               |
| password_hash | Text (255) | Salted hash of the password                         |
| phone         | Text (20)  | Phone number; used for workers; optional for others |
| role          | Choice     | Student/Staff, Maintenance Worker, or Administrator |
| is_active     | Yes/No     | Whether the account can be used                     |

**Table 3.9. REQUEST**

| **Attribute**     | **Type**      | **Description**                                                     |
|-------------------|---------------|---------------------------------------------------------------------|
| request_id (PK)   | Integer       | Unique identifier of the request                                    |
| title             | Text (100)    | Short title                                                         |
| description       | Text (1000)   | Description of the problem                                          |
| category_id (FK)  | Integer       | Category of the problem                                             |
| building_id (FK)  | Integer       | Building where the problem is                                       |
| floor             | Text (10)     | Floor; required for dormitories                                     |
| room_number       | Text (20)     | Room or dorm number; required for dormitories                       |
| photo_path        | Text (255)    | Stored photo; empty if none                                         |
| status            | Choice        | Submitted, Assigned, In Progress, Completed, Rejected, or Cancelled |
| rejection_reason  | Text (500)    | Reason for rejection; empty if not rejected                         |
| requester_id (FK) | Integer       | User who submitted the request                                      |
| created_at        | Date and time | Time of submission                                                  |

**Table 3.10. CATEGORY**

| **Attribute**    | **Type**  | **Description**                          |
|------------------|-----------|------------------------------------------|
| category_id (PK) | Integer   | Unique identifier                        |
| name             | Text (50) | Category name                            |
| is_active        | Yes/No    | Whether it can be chosen in new requests |

**Table 3.11. BUILDING**

| **Attribute**    | **Type**  | **Description**                          |
|------------------|-----------|------------------------------------------|
| building_id (PK) | Integer   | Unique identifier                        |
| campus_area      | Text (50) | Campus area the building belongs to      |
| name_or_block    | Text (50) | Building name or block number            |
| is_dormitory     | Yes/No    | Whether floor and room are required      |
| is_active        | Yes/No    | Whether it can be chosen in new requests |

**Table 3.12. ASSIGNMENT**

| **Attribute**      | **Type**      | **Description**                                |
|--------------------|---------------|------------------------------------------------|
| assignment_id (PK) | Integer       | Unique identifier                              |
| request_id (FK)    | Integer       | Request that is assigned                       |
| worker_id (FK)     | Integer       | Maintenance worker who got the request         |
| assigned_by (FK)   | Integer       | Administrator who made the assignment          |
| assigned_at        | Date and time | Time of assignment                             |
| is_current         | Yes/No        | True for the present assignment of the request |

**Table 3.13. STATUS_HISTORY and NOTE**

| **Attribute**                   | **Type**                  | **Description**                                    |
|---------------------------------|---------------------------|----------------------------------------------------|
| history_id (PK)                 | Integer                   | STATUS_HISTORY: unique identifier                  |
| request_id (FK)                 | Integer                   | STATUS_HISTORY: request concerned                  |
| old_status, new_status          | Choice                    | STATUS_HISTORY: status before and after the change |
| changed_by (FK), changed_at     | Integer, Date and time    | STATUS_HISTORY: who made the change and when       |
| note_id (PK)                    | Integer                   | NOTE: unique identifier                            |
| request_id (FK), author_id (FK) | Integer                   | NOTE: request and the worker who wrote it          |
| text, created_at                | Text (500), Date and time | NOTE: content and time                             |

### 3.4.4. User interface

#### 3.4.4.1. Storyboard / navigational paths

After logging in, each user lands on the home page of the user's role. Figure 3.7 shows the paths between pages.

*Figure 3.7. Navigational paths (diagram omitted; see the .docx)*

#### 3.4.4.2. Screen mock-ups

The following mock-ups show the main screens. They are sketches of the layout and may change in the design phase.

*Figure 3.8. Log in and register screen (diagram omitted; see the .docx)*

*Figure 3.9. New request screen (Student/Staff) (diagram omitted; see the .docx)*

*Figure 3.10. My requests screen (Student/Staff) (diagram omitted; see the .docx)*

*Figure 3.11. Administrator dashboard with filters (diagram omitted; see the .docx)*

*Figure 3.12. Request details with assign and reject actions (Administrator) (diagram omitted; see the .docx)*

*Figure 3.13. My jobs and job details (Maintenance Worker) (diagram omitted; see the .docx)*

# 4. Ethical Considerations

This chapter states the ethical considerations of the Campus Maintenance System and of the project team. It is based on the ACM Code of Ethics and Professional Conduct, which the course requires every student to read and follow. The Code puts the public good first, and it says that it is not an algorithm for solving ethical problems but a basis for decisions. For that reason this chapter does not only list rules. It asks who the system affects, what could go wrong for them, and what the requirements do about it.

## 4.1. Purpose and approach

The project follows the waterfall model, so once this SRS is approved its requirements are fixed, and a problem found later is expensive to remove. The ethical analysis is therefore done now, in the requirements phase. Its results are written as requirements (NFR-12.1 to NFR-12.15 in Section 3.3.12) that can be designed and tested like any other requirement. Section 4.6 then lists the ethical checks for each later phase. The analysis was done in five steps:

- identify everyone the system affects (Section 4.2);

- for each principle of the ACM Code, ask how the system or the team could break it;

- record each issue with the people affected (Section 4.3);

- answer each issue with a requirement or with a commitment of the team (Sections 3.3.12 and 4.5);

- check that the whole Code is covered and say honestly what is not solved (Sections 4.4 and 4.7).

## 4.2. Stakeholders and what is at stake

The ACM Code says that all people are stakeholders in computing. Table 4.1 lists the people who are affected by CMS, including some who never use it.

**Table 4.1. Stakeholders and their ethical concerns**

| **Stakeholder**                  | **Interest in the system**                       | **Main ethical concern**                                                                                            |
|----------------------------------|--------------------------------------------------|---------------------------------------------------------------------------------------------------------------------|
| Students and staff (requesters)  | Get problems fixed and see progress.             | Privacy of name, email, and photos taken in rooms; fair treatment of requests; not being blamed.                    |
| Maintenance workers              | Receive clear jobs and have their work recorded. | Privacy of phone number; not being ranked or watched unfairly; an accurate record of their work.                    |
| Administrators                   | Review, assign, and monitor requests.            | Fairness and accountability of their decisions; protecting the data they can see, which is all of it.               |
| Dormitory proctors               | Today they receive the complaints.               | Not users of CMS. Their informal role is replaced by the system, and they should not be blamed for the old process. |
| People in photos and texts       | None; they are not users.                        | Roommates or visitors may appear in a photo or be named in a description without agreeing to it.                    |
| The university (project owner)   | A working, reliable service.                     | Legal duty for the personal data it holds; responsibility for decisions made through the system.                    |
| The project team                 | Deliver a correct and honest SRS.                | Honesty, competence, fair sharing of work, and credit to the sources used.                                          |
| The wider campus and environment | Safe buildings, less wasted water and power.     | Harm when leaks and faults stay unreported or unrepaired.                                                           |

## 4.3. Ethical issues and how they are handled

Table 4.2 lists the ethical issues found. Each is tied to the ACM principle it concerns and to the requirements that answer it, so that the answer can be traced and tested. Issues that the requirements cannot fully solve are discussed in Section 4.4.

**Table 4.2. Ethical issues and the requirements that address them**

| **ID** | **Ethical issue**                                                                                             | **ACM**       | **How the SRS handles it**                                                                                                                                                                                                                                                       |
|--------|---------------------------------------------------------------------------------------------------------------|---------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| E1     | Personal data (name, email, phone, request text) is collected too widely or reused for other purposes.        | 1.6           | Only the fields in NFR-12.1 are collected: three for a Student/Staff user (FR1) and a phone number for workers (FR5). A privacy notice must be accepted at registration (NFR-12.2). The data is used only to run CMS (NFR-12.8).                                                 |
| E2     | Photos and descriptions may show or name other people or private rooms.                                       | 1.2, 1.6      | The photo is optional (FR9). The form advises what to photograph (NFR-12.4) and not to name or accuse people (NFR-12.5). Photos cannot be opened without login and permission (NFR-12.4, NFR-1.7). The Administrator may reject a request that breaks the rule (FR18).           |
| E3     | People see more personal data than they need.                                                                 | 1.6, 1.7      | Each role sees only what the job needs: NFR-12.3, NFR-1.7, and role checks on the server (NFR-10.2).                                                                                                                                                                             |
| E4     | Data is kept too long, or a person cannot correct or delete it.                                               | 1.6           | A fixed retention period that the user is told about (NFR-12.6, NFR-12.2), and correction or deletion on request within 7 days (NFR-12.7).                                                                                                                                       |
| E5     | Unauthorized access, a data breach, or personal data stored outside the country.                              | 1.2, 2.3, 2.9 | Login, roles, hashed passwords, session and lockout rules, validated input, and HTTPS (NFR-10.1 to NFR-10.8); daily backup (NFR-7.3); hosting in Ethiopia (NFR-12.9); users told within 72 hours of a confirmed breach (NFR-12.14).                                              |
| E6     | A dangerous problem is reported through CMS and left waiting.                                                 | 1.2, 2.5      | Users are told that CMS is not for emergencies and where to go instead (NFR-12.12). Pending requests are counted for the Administrator (FR21) and the status is visible to the requester (FR13). The remaining risk is in Section 4.4.                                           |
| E7     | Unfair treatment: favouring some requesters, rejecting without a reason, or no way to complain.               | 1.3, 1.4      | Only the Administrator assigns or rejects (NFR-1.3). A rejection needs a reason that the requester can read (FR18, NFR-1.8). Reassignments and all Administrator actions are recorded (FR19, FR26, NFR-12.13). Complaints have a contact and a 5-working-day answer (NFR-12.10). |
| E8     | Some users are excluded, for example by disability or a weak connection.                                      | 1.4           | Pages work on small screens (NFR-2.4); status is shown as text and not by colour alone (NFR-2.6); labels, keyboard use, and contrast (NFR-12.11); the photo is optional, so a weak connection does not block a request (FR9). English only is a limit (Section 4.4).             |
| E9     | Records are used to blame or punish workers or residents.                                                     | 1.2, 3.3      | The system does not rank or score anyone, and the summaries are counts by status and category (NFR-12.8, FR21). The history records facts only: who changed what, and when (FR26).                                                                                               |
| E10    | Wrong, lost, or altered information, such as a false status or a deleted request.                             | 1.3           | Only the allowed role can make each change (NFR-1.3, NFR-1.4, FR27). Every change is recorded and cannot be edited (FR26, NFR-12.13). A confirmed request is never lost (NFR-7.2). No repair time is promised (NFR-12.12).                                                       |
| E11    | Other people's work is used without credit or licence.                                                        | 1.5           | Free or open-source tools only (NFR-11.2); every library, font, icon, and image is listed with its licence (NFR-12.15); sources are cited in Chapter 5.                                                                                                                          |
| E12    | Wider effects: water and power are wasted while faults wait, and the campus may come to depend on the system. | 1.1, 3.7      | The system aims at faster and tracked repairs (Section 1.3). Availability and backup are required (NFR-5.5, NFR-7.3). Dependence is reviewed in the maintenance phase (Section 4.6).                                                                                             |

## 4.4. Limitations and open points

The ACM Code asks professionals to be honest about what a system cannot do (principle 1.3) and to report risks (principles 1.2 and 2.5). The following points are not fully solved by this SRS.

- **No priority levels.** Priority levels are out of scope (Section 1.2), so the Administrator chooses the order of work. A dangerous fault may wait behind a minor one. NFR-12.12 warns users, but the team recommends adding priority levels first among the future work.

- **English only.** NFR-2.3 limits the interface to English, which serves people who do not read English less well. Principle 1.4 asks for systems that are as inclusive as possible; Amharic support is future work and is accepted as a limit for this semester.

- **Proposed values.** The retention period (2 years), the response times (7 days, 5 working days), and the breach notice (72 hours) are proposals. They need to be confirmed with the supervisor and the university.

- **Legal review.** The team is not a legal adviser (principle 2.6). The Personal Data Protection Proclamation No. 1321/2024 is used as a guide for NFR-12.9, and its other rules, for example on consent and on the rights of data subjects, should be checked by a person qualified in law before real use.

- **Account correction and deletion.** NFR-12.7 needs an Administrator function to correct or delete a user. It is not among FR1 to FR27, so it will be specified in the design phase, through the change procedure of NFR-8.4 if the supervisor agrees.

- **Trust in Administrators.** An Administrator can see every request. The record of Administrator actions (NFR-12.13) lets misuse be found, but it does not prevent it.

- **Existing system not confirmed.** Chapter 2 is based on the team's own experience (Section 2.2.2). When the team confirms it with students, workers, and administrators, it shall explain the purpose, ask for agreement, and not record names (see Section 4.5).

- **Course project.** The system is built as a course project. Use with real campus data would need the approval of the university.

## 4.5. Professional conduct of the project team

Sections 2 and 4 of the ACM Code apply to the team itself, not only to the system. The team commits to the following while preparing this document and the later phases.

- **Honesty (1.3, 2.1).** State what the system can and cannot do; give no figure that was not measured, as in Section 2.2.1; and claim no test that was not done.

- **Credit (1.5).** Cite every source in Chapter 5 and mark any text, diagram, or code taken from other work. The SRS template is by Dr. Dagmawi Lemma.

- **Use of tools (1.3, 2.1).** If the course allows writing or coding assistants, the team declares their use to the supervisor. The team stays responsible for everything it submits.

- **Competence (2.2, 2.6).** Where the team lacks expertise, for example in security or law, it tells the supervisor and asks for review and does not pretend to know.

- **Review (2.4).** Each chapter is read by at least one other member before submission, and the supervisor reviews the SRS before it is approved.

- **No real personal data (1.6).** Design, mock-ups, and tests use invented names and data and never the data of real students, staff, or workers.

- **Authorized access only (2.8).** The team does not enter any university system or read anyone's data without permission, including while confirming the existing system.

- **Fair teamwork (1.4, 3.3).** Work is shared fairly, every member who contributed is named on the cover page, and disagreements are settled by discussion and, if needed, with the supervisor.

- **Reporting risks (1.2, 2.5).** A member who finds a risk, such as a security weakness, reports it to the team and the supervisor at once and does not hide it.

- **Rules (2.3).** The team follows the academic integrity rules of Addis Ababa University and the law.

## 4.6. Ethics across the waterfall phases

Ethics does not end with this chapter. Table 4.3 shows the ethical work in each phase of the waterfall model (Table 3.3). Every ethical requirement of Section 3.3.12 is covered by at least one test case, as NFR-7.5 requires.

**Table 4.3. Ethical activities in each waterfall phase**

| **Phase**                      | **Ethical activities**                                                                                                                                                                                                                                                                                                            | **ACM principles**             |
|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------|
| 1\. Requirements (current)     | Stakeholder analysis; register of ethical issues (Table 4.2); ethical requirements (Section 3.3.12); review and approval by the supervisor.                                                                                                                                                                                       | 1.1 to 1.7, 2.1, 2.4, 2.5, 3.1 |
| 2\. Design                     | Privacy by design: the data model holds only the fields in Tables 3.8 to 3.13; role checks on the server; a plan for retention and deletion; mock-ups checked for accessibility; security design reviewed; list of licences started.                                                                                              | 1.4, 1.5, 1.6, 2.9             |
| 3\. Implementation             | Secure coding (input validation, salted password hashes); no real data in development; licence of each library checked; code reviewed by another member.                                                                                                                                                                          | 1.5, 2.1, 2.4, 2.9             |
| 4\. Testing                    | A test case for each ethical requirement (privacy notice, worker and requester views, photo access without login, retention, accessibility); role-authorization tests; invented test data; privacy and security defects fixed before deployment. A system with an unresolved major risk is not deployed.                          | 1.6, 2.5, 2.9                  |
| 5\. Deployment and maintenance | HTTPS, backups, and hosting in Ethiopia; breach procedure ready; retention enforced; use of the system monitored so that fair access for people without a device is considered if the campus comes to depend on it; users told well before the system is changed or retired; ethics rechecked for every change request (NFR-8.4). | 1.2, 2.9, 3.6, 3.7             |

## 4.7. Coverage of the ACM Code

Table 4.4 shows where each principle of the ACM Code is applied in this document.

**Table 4.4. Coverage of the ACM Code of Ethics and Professional Conduct**

| **ACM principle**                                  | **How it is applied in CMS or by the team**                                                                                                                                                                                  | **Where**               |
|----------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------|
| 1.1 Contribute to society and human well-being     | Faster, tracked repairs; less wasted water; use by all campus members.                                                                                                                                                       | Sec. 1.3; E8, E12       |
| 1.2 Avoid harm                                     | Emergency notice; no profiling; protection of data and photos.                                                                                                                                                               | E2, E5, E6, E9          |
| 1.3 Be honest and trustworthy                      | Accurate status and history; no promised repair times; limits stated openly.                                                                                                                                                 | E7, E10; Sec. 4.4, 4.5  |
| 1.4 Be fair and not discriminate                   | Reasons for rejection; a way to complain; accessible design.                                                                                                                                                                 | E7, E8                  |
| 1.5 Respect the work of others                     | Free tools, licence list, and cited sources.                                                                                                                                                                                 | E11; Chapter 5          |
| 1.6 Respect privacy                                | Minimal data, notice and consent, limited use, retention, correction, and deletion.                                                                                                                                          | E1 to E4                |
| 1.7 Honor confidentiality                          | Each role sees only the data it needs.                                                                                                                                                                                       | E3; NFR-1.7             |
| 2.1 and 2.2 Quality and competence                 | Measurable requirements, testing, and honesty about the team's limits.                                                                                                                                                       | NFR-7.x; Sec. 4.5, 4.6  |
| 2.3 Know and respect rules                         | Data protection law, hosting in Ethiopia, and university rules.                                                                                                                                                              | NFR-12.9; Sec. 4.4, 4.5 |
| 2.4 Professional review                            | Peer and supervisor review in every phase.                                                                                                                                                                                   | Sec. 4.5, 4.6           |
| 2.5 and 2.6 Evaluate risks; work within competence | Issue register, open points, and legal review before real use.                                                                                                                                                               | Table 4.2; Sec. 4.4     |
| 2.7 Foster public awareness                        | User guides and a plain privacy notice.                                                                                                                                                                                      | NFR-3.2, NFR-12.2       |
| 2.8 Access only when authorized                    | Authentication for every user; the team accesses no system without permission.                                                                                                                                               | NFR-10.1; Sec. 4.5      |
| 2.9 Secure systems                                 | Security requirements and breach notice.                                                                                                                                                                                     | E5; NFR-10.x, NFR-12.14 |
| 3.1 to 3.7 Leadership principles                   | Public good in every phase (3.1); care in changing or retiring the system (3.6) and when it becomes part of campus life (3.7). The other principles are for organization leaders, and the team applies them in its own work. | Sec. 4.5, 4.6; E12      |
| 4.1 and 4.2 Compliance with the Code               | The team upholds the Code and reports breaches it sees.                                                                                                                                                                      | Sec. 4.5                |

# 5. References

\[1\] Lemma, D. Software Requirement Specification template and guideline, Introduction to Software Engineering (CoSc3311), Addis Ababa University.

\[2\] IEEE Std 830-1998. IEEE Recommended Practice for Software Requirements Specifications. IEEE, 1998.

\[3\] ISO/IEC/IEEE 29148:2018. Systems and software engineering: Life cycle processes: Requirements engineering.

\[4\] Sommerville, I. Software Engineering, 10th edition. Pearson, 2016.

\[5\] Campus Maintenance System project proposal and presentation script, project group, 2026.

\[6\] Association for Computing Machinery. ACM Code of Ethics and Professional Conduct. ACM, 2018. https://www.acm.org/code-of-ethics (course copy adapted by Dr. Dagmawi Lemma, Introduction to Software Engineering, CoSc 3311, Addis Ababa University, 2026/27).

\[7\] Federal Democratic Republic of Ethiopia. Personal Data Protection Proclamation No. 1321/2024. Federal Negarit Gazette, 24 July 2024.

\[8\] World Wide Web Consortium (W3C). Web Content Accessibility Guidelines (WCAG) 2.1. W3C, 2018. https://www.w3.org/TR/WCAG21/

# Annex

The annex is not numbered as a chapter. Because the existing system uses no forms or documents, the annex contains the request form that the proposed system will use.

## Annex 1. Maintenance Request Form (proposed)

This form is cited in FR7 to FR9. The same fields are entered on the New Request screen (Figure 3.9).

| **Field**                       | **Format**                                                                              | **Required**                            |
|---------------------------------|-----------------------------------------------------------------------------------------|-----------------------------------------|
| Title                           | Text, 1 to 100 characters                                                               | Yes                                     |
| Description                     | Text, 1 to 1000 characters                                                              | Yes                                     |
| Category                        | One of: Plumbing/Water, Electrical, Furniture, Doors and Locks, Network/Internet, Other | Yes                                     |
| Campus area                     | Chosen from the list kept by the Administrator                                          | Yes                                     |
| Building (name or block number) | Chosen from the list kept by the Administrator                                          | Yes                                     |
| Floor                           | Text, up to 10 characters                                                               | Yes for dormitories; otherwise optional |
| Room or dorm number             | Text, up to 20 characters                                                               | Yes for dormitories; otherwise optional |
| Photo                           | One JPEG or PNG file, up to 5 MB                                                        | No                                      |
