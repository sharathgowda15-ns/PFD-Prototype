# System Design Document (SDD)

## 1. High-Level System Architecture

The Process Flow Diagram (PFD) application is designed as a cloud-native, microservices-based application. This architecture ensures scalability, maintainability, and resilience. The system is composed of several key services that work together to provide a seamless user experience.

### Architecture Diagram

```
[User] <--> [Web Browser] <--> [API Gateway] <--> [Authentication Service]
                                       |
                                       +--> [PFD Service] <--> [Real-time Collaboration Service]
                                       |
                                       +--> [File Storage Service]
                                       |
                                       +--> [Rendering Service]
                                       |
                                       +--> [Notification Service]
```

## 2. Component Diagrams and Module Breakdown

### 2.1. Frontend Application

- **Description**: A single-page application (SPA) built with a modern JavaScript framework (e.g., React, Angular, or Vue.js).
- **Modules**:
  - **UI Components**: Reusable UI elements for the canvas, toolbox, properties panel, etc.
  - **State Management**: Manages the application's state (e.g., using Redux or Vuex).
  - **API Client**: Handles communication with the backend services.
  - **Rendering Engine**: Renders the PFD on the canvas (using SVG, Canvas, or WebGL).

### 2.2. Backend Services

#### 2.2.1. API Gateway

- **Description**: The single entry point for all client requests. It routes requests to the appropriate microservice.
- **Responsibilities**:
  - Request routing
  - Authentication and authorization
  - Rate limiting
  - SSL termination

#### 2.2.2. Authentication Service

- **Description**: Handles user authentication and authorization.
- **Responsibilities**:
  - User registration and login
  - JWT (JSON Web Token) generation and validation
  - Role-based access control (RBAC)

#### 2.2.3. PFD Service

- **Description**: The core service that manages PFD data.
- **Responsibilities**:
  - CRUD operations for PFDs
  - Business logic for PFD manipulation
  - Collaboration logic

#### 2.2.4. Real-time Collaboration Service

- **Description**: Enables real-time collaboration between multiple users on the same PFD.
- **Technologies**: WebSockets (e.g., using Socket.io or a managed service like AWS AppSync).

#### 2.2.5. File Storage Service

- **Description**: Stores PFD files and other assets.
- **Technologies**: Cloud storage solutions like Amazon S3 or Google Cloud Storage.

#### 2.2.6. Rendering Service

- **Description**: Handles server-side rendering of PFDs for export or thumbnail generation.
- **Technologies**: Headless browser (e.g., Puppeteer) or a dedicated rendering library.

#### 2.2.7. Notification Service

- **Description**: Sends notifications to users (e.g., email, in-app notifications).
- **Technologies**: Services like Amazon SNS or a custom implementation.

## 3. Technology Stack Recommendations

- **Frontend**: React with TypeScript, Redux for state management, and a component library like Material-UI.
- **Backend**: Node.js with Express.js or NestJS for building microservices.
- **Database**: A combination of a NoSQL database (e.g., MongoDB) for storing flexible PFD data and a relational database (e.g., PostgreSQL) for user data and metadata.
- **Real-time Communication**: WebSockets using Socket.io.
- **Infrastructure**: Docker for containerization, Kubernetes for orchestration, and a cloud provider like AWS or Google Cloud.
- **CI/CD**: Jenkins, GitLab CI, or GitHub Actions.

## 4. System Interactions and Data Flow

1. **User Authentication**:
   - The user enters their credentials in the frontend application.
   - The frontend sends the credentials to the API Gateway.
   - The API Gateway routes the request to the Authentication Service.
   - The Authentication Service validates the credentials and returns a JWT.
   - The frontend stores the JWT and includes it in subsequent requests.

2. **Creating a new PFD**:
   - The user clicks the "New PFD" button in the frontend.
   - The frontend sends a `POST` request to the API Gateway.
   - The API Gateway routes the request to the PFD Service.
   - The PFD Service creates a new PFD in the database and returns the PFD's ID.
   - The frontend navigates to the new PFD's editor page.

3. **Real-time Collaboration**:
   - User A and User B open the same PFD.
   - Both users establish a WebSocket connection with the Real-time Collaboration Service.
   - When User A makes a change, the frontend sends the change to the Real-time Collaboration Service via the WebSocket.
   - The Real-time Collaboration Service broadcasts the change to all other users connected to the same PFD (in this case, User B).
   - User B's frontend receives the change and updates the canvas accordingly.

4. **Exporting a PFD**:
   - The user clicks the "Export" button.
   - The frontend sends a request to the API Gateway.
   - The API Gateway routes the request to the Rendering Service.
   - The Rendering Service loads the PFD data, renders it to the desired format (e.g., PDF, PNG), and returns the file.
   - The frontend prompts the user to download the file.
