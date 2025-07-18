# Document Sharing & Organization Domain — Knowledge Transfer (KT) Document

---

## **Overview**
This document describes the updated and new backend workflows for document sharing, organization domain management, and access control. It is intended for frontend developers to understand the new API contracts, data flow, and user experience for integration and development.

---

## **User Flow & New Features: Step-by-Step Explanation**

### 1. **What’s New?**
- **Three Document Sharing Types:**
  - **Secure Public:** Any authenticated user can access.
  - **Secure Internal:** Only users whose email domain matches an organization domain can access.
  - **Secret:** Only users explicitly listed in the document’s access list can access.
- **Organization Domain Management:**
  - Admins can add/remove domains for their organization.
  - Users are auto-assigned to orgs if their email matches a registered domain.
  - Domains are unique to organizations (no overlap).
- **Admin Overrides:**
  - Admins can manually add or remove users from their organization, regardless of email domain.
- **Access Control Logic:**
  - All document access checks now respect the new sharing type and organization/domain rules.
  - Sharing type is now a property of each document and is enforced at the API/service level.

---

### 2. **User & Admin Flows**

#### **A. Organization Domain Setup**
- **Admin adds domains** to their organization via the new domain management endpoints.
- **System validates** that the domain is not already assigned to another organization.
- **All users** with emails matching the new domain are **auto-assigned** to the organization.
- **Admin can override** and manually add/remove users as needed.

#### **B. Document Creation & Sharing**
- **User creates a document** and selects a sharing type (`Secure Public`, `Secure Internal`, or `Secret`).
- **If `Secret` is chosen:** User provides an explicit access list (user IDs/emails).
- **Document is saved** with the selected sharing type and access list (if applicable).

#### **C. Document Access**
- **User requests access** to a document.
- **System checks sharing type:**
  - **Secure Public:** Any logged-in user is granted access.
  - **Secure Internal:** User’s email domain is checked against the document owner’s organization domains. Access is granted if there’s a match.
  - **Secret:** Only users on the document’s access list are granted access.
- **If access is denied,** a clear error message is returned.

#### **D. Organization Membership Updates**
- **When a new domain is added,** all users with matching emails are auto-assigned to the org.
- **If a user’s email changes** (not allowed in this workflow), they would lose org membership, but email changes are now blocked.
- **Admins can always override** and manually manage org membership.

---

### 3. **How Document Sharing & Access Control Work**
- **Sharing type** is set at document creation and enforced on all access endpoints.
- **Access checks** are performed server-side for every document operation (download, view, request DEK, etc.).
- **Secret sharing** allows owners to manage an explicit access list for each document.
- **All access errors** return a clear, standardized error response (see Error Response Example below).

---

### 4. **Organization Domain Management & Auto-Assignment**
- **Admins manage domains** via dedicated endpoints (see API section below).
- **When a domain is added:**
  - All users with matching email domains are auto-assigned to the org (if not already in any org).
- **On user registration/login:**
  - If a user’s email matches a registered org domain, they are auto-assigned to that org.
- **Domains are unique:**
  - A domain can only belong to one organization at a time.

---

### 5. **Admin Override & Secret Sharing**
- **Admins can manually add/remove users** to/from their organization, regardless of email domain, via admin endpoints.
- **Secret sharing** allows document owners to grant access to specific users or organizations, even if they are not in the same org or domain.

---

### 6. **User Experience Improvements**
- **Seamless onboarding:** Users are auto-assigned to orgs based on email.
- **Clear error messages:** Users know why access is denied.
- **Admin flexibility:** Full control over org membership and domains.
- **Consistent, secure sharing:** All access is validated server-side, with no client-side trust.

---

Refer to the following sections for API payloads, error responses, and detailed integration notes.

---

## **Sample API Payloads**

### 1. **Organization Domain Management**

#### Add Domain
- **POST** `/organizations/:id/domains`
- **Request Body:**
```json
{
  "domain": "example.com"
}
```
- **Response:**
```json
"example.com"
```

#### Remove Domain
- **DELETE** `/organizations/:id/domains`
- **Request Body:**
```json
{
  "domain": "example.com"
}
```
- **Response:**
```json
"example.com"
```

#### List Domains
- **GET** `/organizations/:id/domains`
- **Response:**
```json
["example.com", "another.com"]
```

---

### 2. **Document Upload**

#### Upload Document
- **POST** `/v1/docs`
- **Request (multipart/form-data):**
  - `name`: "My Document"
  - `type`: "application/pdf"
  - `plaintext_dek`: "base64string..."
  - `sharingType`: "INTERNAL" (or "PUBLIC" or "SECRET")
  - `encrypted_document_blob`: (file upload)
  - (optional) `original_mimetype`, `html_template`, `expires_at`, `max_views`

- **Response:**
```json
{
  "id": "...",
  "creatorId": "...",
  "name": "My Document",
  "type": "application/pdf",
  "originalMimetype": "application/pdf",
  "htmlTemplate": null,
  "expiresAt": null,
  "maxViews": null,
  "currentViews": 0,
  "createdAt": "2024-06-15T12:00:00.000Z",
  "updatedAt": "2024-06-15T12:00:00.000Z",
  "sharingType": "INTERNAL"
}
```

---

### 3. **Document Access Control**

#### Get Document Metadata
- **GET** `/v1/docs/:id`
- **Response:** (same as above)

#### Download Document
- **GET** `/v1/docs/:id/download-blob`
- **Response:**
  - Binary file download (Content-Type: application/octet-stream)

#### View Watermarked PDF
- **GET** `/v1/docs/:id/view-watermarked-pdf`
- **Response:**
  - PDF stream (Content-Type: application/pdf)

#### Get Plaintext DEK
- **POST** `/v1/docs/:id/request-dek`
- **Response:**
```json
{
  "plaintext_dek": "base64string..."
}
```

---

### 4. **Secret Document Sharing (Access List)**

#### Share Document (Add to Access List)
- **POST** `/v1/docs/:id/access`
- **Request Body:**
```json
{
  "emails": ["user1@example.com", "user2@example.com"],
  "organization_ids": ["org-uuid-1", "org-uuid-2"]
}
```
- **Response:**
```json
{
  "message": "Access granted"
}
```

#### List Access
- **GET** `/v1/docs/:id/access`
- **Response:**
```json
[
  {
    "sharedAccessId": "...",
    "documentId": "...",
    "userId": "...",
    "email": "user1@example.com",
    "accessLevel": "view",
    "expiresAt": null,
    "sharedAt": "2024-06-15T12:00:00.000Z",
    "sharedByUserId": "..."
  }
]
```

---

### 5. **Manual Admin Override**

#### Add User to Org
- **POST** `/admin/organizations/:id/members`
- **Request Body:**
```json
{
  "userEmail": "user3@example.com"
}
```
- **Response:**
```json
{
  "message": "User added to organization"
}
```

#### Remove User from Org
- **DELETE** `/admin/organizations/:id/members/:userId`
- **Response:**
```json
{
  "message": "User removed from organization"
}
```

---

## **Error Response Example**
```json
{
  "statusCode": 403,
  "message": "You do not have access to this document.",
  "error": "Forbidden"
}
```

---

## **1. Organization Domain Management**

### **Purpose**
- Allow organization admins to manage (add/remove/list) email domains for their organization.
- Automatically assign users to organizations based on their email domain.

### **APIs**
- **Add Domain:**
  - `POST /organizations/:id/domains`
  - Body: `{ domain: string }`
  - Admin only. Adds a domain to the organization. All users with matching email domains (not already in an org) are auto-assigned.

- **Remove Domain:**
  - `DELETE /organizations/:id/domains`
  - Body: `{ domain: string }`
  - Admin only. Removes a domain from the organization.

- **List Domains:**
  - `GET /organizations/:id/domains`
  - Returns: `[string]` (list of domains for the org)

### **Frontend Integration**
- Provide UI for org admins to add/remove domains.
- Show current domains for the org.

---

## **2. User-Organization Assignment**

### **Purpose**
- Automatically assign users to organizations based on their email domain at registration/login.
- Manual override by admin is still possible.

### **Workflow**
- On registration/login, if a user’s email domain matches an org domain, they are auto-assigned to that org (if not already in any org).
- If a domain is added to an org, all matching users are assigned.
- Admins can manually add/remove users to/from orgs via admin APIs.

---

## **3. Document Upload & Sharing Type**

### **Purpose**
- Allow users to specify how a document should be shared at upload time.

### **API**
- **Upload Document:**
  - `POST /v1/docs`
  - Auth: JWT required
  - Body: `multipart/form-data`
    - Fields:
      - `name` (string): Document name
      - `type` (string): MIME type
      - `plaintext_dek` (string): Data encryption key
      - `sharingType` (string, required): One of `PUBLIC`, `INTERNAL`, `SECRET`
      - (other optional fields: `original_mimetype`, `html_template`, `expires_at`, `max_views`)
      - `encrypted_document_blob` (file): The encrypted document

### **Frontend Integration**
- Add a UI control (dropdown/radio) for selecting sharing type during upload.
- Ensure `sharingType` is sent in the form data.

---

## **4. Document Access Control**

### **Purpose**
- Enforce access to documents based on the selected sharing type.

### **Access Rules**
- **PUBLIC:** Any authenticated user can access.
- **INTERNAL:** Only users whose email domain matches any domain of the uploader’s org can access.
- **SECRET:** Only users in the document’s access list (or the owner) can access.

### **APIs**
- **Get Document Metadata:** `GET /v1/docs/:id`
- **Download Document:** `GET /v1/docs/:id/download-blob`
- **View Watermarked PDF:** `GET /v1/docs/:id/view-watermarked-pdf`
- **Get Plaintext DEK:** `POST /v1/docs/:id/request-dek`

### **Frontend Integration**
- Handle access errors (403) gracefully in the UI.
- Show/hide documents based on user’s access (if listing is implemented).

---

## **5. Secret Document Sharing (Access List)**

### **Purpose**
- For `SECRET` documents, allow owners to manage an explicit access list.

### **APIs**
- **Share Document:** `POST /v1/docs/:id/access` (add users/orgs to access list)
- **List Access:** `GET /v1/docs/:id/access`

### **Frontend Integration**
- Provide UI for owners to add/remove users/orgs from the access list for secret documents.

---

## **6. Manual Admin Override**

### **Purpose**
- Allow admins to manually add/remove users to/from orgs, regardless of domain.

### **APIs**
- **Add User:** `POST /admin/organizations/:id/members` (body: `{ userEmail: string }`)
- **Remove User:** `DELETE /admin/organizations/:id/members/:userId`

### **Frontend Integration**
- Provide UI for admin to manage org members.

---

## **7. Data Consistency & Migration**
- All existing documents have `sharing_type` set to `SECRET` by default.
- All org domains and memberships are consistent after migration.

---

## **8. API Documentation & Testing**
- All new/updated endpoints and DTOs are documented in Swagger/OpenAPI (`/api` or `/docs`).
- Test all flows: document upload, access, org domain management, user assignment, and admin override.

---

## **Summary Table: New/Changed APIs**

| Endpoint                                 | Method | Purpose/Change                                 |
|------------------------------------------|--------|-----------------------------------------------|
| /organizations/:id/domains               | POST   | Add domain to org (admin only)                |
| /organizations/:id/domains               | DELETE | Remove domain from org (admin only)           |
| /organizations/:id/domains               | GET    | List org domains                              |
| /v1/docs                                 | POST   | Upload doc (now requires sharingType)         |
| /v1/docs/:id                             | GET    | Get doc metadata (access enforced)            |
| /v1/docs/:id/download-blob               | GET    | Download doc (access enforced)                |
| /v1/docs/:id/view-watermarked-pdf        | GET    | View watermarked PDF (access enforced)        |
| /v1/docs/:id/request-dek                 | POST   | Get plaintext DEK (access enforced)           |
| /v1/docs/:id/access                      | POST   | Add users/orgs to access list (SECRET only)   |
| /v1/docs/:id/access                      | GET    | List access for doc (SECRET only)             |
| /admin/organizations/:id/members         | POST   | Admin: add user to org                        |
| /admin/organizations/:id/members/:userId | DELETE | Admin: remove user from org                   |

---

**For any questions or clarifications, contact the backend team.**
