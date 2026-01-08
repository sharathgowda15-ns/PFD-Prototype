# Database Design Document

## 1. Data Model and Entity-Relationship Diagrams

The database will be designed to support the storage of user data, PFDs, and their elements. We will use a combination of relational and NoSQL databases to leverage the strengths of each.

### 1.1. Relational Data Model (PostgreSQL)

The relational database will store user information, project metadata, and access control lists.

**ER Diagram (Textual Representation):**

```
[Users]
- user_id (PK)
- username
- email
- password_hash
- created_at
- updated_at

[Projects]
- project_id (PK)
- project_name
- owner_id (FK to Users)
- created_at
- updated_at

[Project_Members]
- project_id (FK to Projects)
- user_id (FK to Users)
- role (e.g., owner, editor, viewer)

[PFDs]
- pfd_id (PK)
- pfd_name
- project_id (FK to Projects)
- created_at
- updated_at
```

### 1.2. NoSQL Data Model (MongoDB)

The NoSQL database will store the actual PFD content, including elements, connections, and their properties. This provides the flexibility needed for complex and evolving diagram structures.

**PFD Document Structure (Example):**

```json
{
  "_id": "pfd_id",
  "name": "My First PFD",
  "projectId": "project_id",
  "elements": [
    {
      "id": "element_1",
      "type": "pump",
      "x": 100,
      "y": 200,
      "properties": {
        "label": "P-101",
        "flow_rate": 100
      }
    },
    {
      "id": "element_2",
      "type": "tank",
      "x": 300,
      "y": 200,
      "properties": {
        "label": "T-101",
        "capacity": 5000
      }
    }
  ],
  "connections": [
    {
      "id": "conn_1",
      "from": "element_1",
      "to": "element_2",
      "properties": {
        "type": "pipeline",
        "diameter": 6
      }
    }
  ]
}
```

## 2. Schema Design for Storing PFD Elements

As shown in the NoSQL data model, each PFD will be a single document in a MongoDB collection. This design offers several advantages:

- **Flexibility**: Easily accommodate new element types and properties without schema migrations.
- **Performance**: Retrieving a PFD requires a single database query.
- **Scalability**: MongoDB's horizontal scaling capabilities can handle a large number of PFDs.

## 3. Version Control and History Tracking Structure

To support version control and history tracking, we will create a separate collection to store historical versions of PFDs.

**PFD_History Collection (MongoDB):**

```json
{
  "_id": "history_id",
  "pfdId": "pfd_id",
  "version": 1,
  "timestamp": "2023-10-27T10:00:00Z",
  "userId": "user_id",
  "pfdData": { ... } // A snapshot of the PFD at this version
}
```

- When a user saves a PFD, we will create a new document in the `PFD_History` collection with the current state of the PFD.
- This allows us to revert to previous versions and track changes over time.

## 4. Query Optimization Requirements

- **Indexing**: We will create indexes on frequently queried fields, such as `pfd_id`, `project_id`, and `user_id`.
- **Query Patterns**: Queries will be designed to be as specific as possible to minimize the amount of data returned.
- **Aggregation**: For analytical purposes, we will use MongoDB's aggregation framework to process data on the server side.
- **Caching**: A caching layer (e.g., Redis) will be implemented to cache frequently accessed PFDs and reduce database load.
