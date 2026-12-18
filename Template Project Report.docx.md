![][image1]

**CSE471: System Analysis and Design**  
**Project Report**  
**Project Title:** Project Title Here

| Group No: \#\#, CSE471 Lab Section: \#\#,  Fall 2024 |  |
| ----- | ----- |
| **ID** | **Name** |
|  |  |
|  |  |
|  |  |
|  |  |

**Submission Date:**

**Table of Contents**

[1\. System Request	3](#system-request)

[Business need:	3](#business-need:)

[Business requirements:	3](#business-requirements:)

[Business value:	3](#business-value:)

[Special issues or constraints:	3](#special-issues-or-constraints:)

[2\. Functional Requirements	3](#functional-requirements)

[3\. Technology (Framework, Languages)	3](#technology-\(framework,-languages\))

[4\. Backend Development	3](#backend-development)

[5\. User Interface Design	3](#user-interface-design)

[6\. Frontend Development	3](#frontend-development)

[7\. User Manual	3](#user-manual)

[8\. Performance and Network Analysis	3](#performance-and-network-analysis)

[9\. Github Repo \[Public\] Link	4](#github-repo-[public]-link)

[10\. Link of Deployed Project	4](#link-of-deployed-project)

[11\. Individual Contribution	4](#individual-contribution)

[12\. References	5](#references)

1. # **System Request** {#system-request}

## Business need: {#business-need:}

## Business requirements: {#business-requirements:}

## Business value: {#business-value:}

## Special issues or constraints: {#special-issues-or-constraints:}

2. # **Functional Requirements** {#functional-requirements}

3. # **Technology (Framework, Languages)** {#technology-(framework,-languages)}

4. # **Backend Development** {#backend-development}

The backend of KarigorHaat is powered by **Next.js API Routes**, enabling a serverless architecture where backend logic resides within the same project as the frontend. We use **MongoDB** as our primary database, interacting with it via **Mongoose** for object modeling. This ensures a seamless, type-safe development experience when combined with TypeScript.

Key technologies include:
-   **Runtime**: Node.js (via Next.js)
-   **Database**: MongoDB
-   **ORM/ODM**: Mongoose
-   **Authentication**: NextAuth.js (supporting multiple providers and roles)
-   **Payment Gateway**: SSLCommerz
-   **AI Services**: Google Gemini API

Below are key backend components with their locations:

### 1. Database Connection (`src/lib/db.ts`)
This module establishes a cached connection to our MongoDB database. It implements the Singleton pattern to prevent multiple connections from being created during hot reloads in development or serverless function invocations in production.

[add snippet] Location: `src/lib/db.ts`

### 2. Authentication Handler (`src/app/api/auth/[...nextauth]/route.ts`)
We utilize NextAuth.js for secure authentication. This file configures the authentication providers (Credentials, Google), session strategies (JWT), and callbacks to handle user roles (Admin, Artisan, Buyer) ensuring role-based access control (RBAC).

[add snippet] Location: `src/app/api/auth/[...nextauth]/route.ts`

### 3. Product API Route (`src/app/api/products/route.ts`)
This API route handles the CRUD operations for products. It supports filtering, pagination, and searching. The GET method retrieves products based on query parameters, while the POST method allows verified artisans to list new items with image URLs and inventory details.

[add snippet] Location: `src/app/api/products/route.ts`

### 4. Order Processing API (`src/app/api/orders/route.ts`)
The order API manages the checkout lifecycle. It validates cart items, calculates totals including shipping and taxes, creates order records in the database, and initiates the payment process using SSLCommerz. It also handles inventory deduction upon successful order placement.

[add snippet] Location: `src/app/api/orders/route.ts`

### 5. Payment Gateway Integration (`src/lib/sslcommerz.ts`)
This service class encapsulates the logic for interacting with the SSLCommerz payment gateway. It handles session initialization, validation of payment parameters, and processing of Instant Payment Notifications (IPN) to update order statuses in real-time.

[add snippet] Location: `src/lib/sslcommerz.ts`

### 6. Database Schema Diagram (ER / MongoDB Collections)

![KarigorHaat MongoDB Collections & ER Schema Diagram](docs/diagrams/schema-diagram.png)

*Diagram file: `docs/diagrams/schema-diagram.png` (generated from Mongoose schemas in `src/model/`).*

```mermaid
erDiagram
    USER ||--o{ PRODUCT : "lists (artisan)"
    USER ||--o{ ORDER : "places (buyerId)"
    PRODUCT ||--o{ ORDER : "ordered in (items.productId)"
    USER ||--o{ CUSTOM_ORDER : "requests / fulfills"
    CUSTOM_ORDER ||--o| ORDER : "converts to (orderId)"
    CUSTOM_ORDER ||--o{ CHAT_THREAD : "negotiates in"
    CHAT_THREAD ||--o{ CHAT_MESSAGE : "contains"
    USER ||--o{ CHAT_MESSAGE : "sends"
    ORDER ||--o{ SHIPMENT : "tracked via"
    ORDER ||--o{ PAYMENT : "settled via"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ NOTIFICATION : "receives"
    ORDER ||--o{ FRAUD_ALERT : "flagged by"

    USER {
        ObjectId _id PK
        string firstName
        string lastName
        string[] roles "BUYER, ARTISAN, ADMIN"
        string status "PENDING_VERIFICATION, ACTIVE"
        object nidInfo "nidNumber, KYC verificationStatus"
        array mfsAccounts "BKASH, NAGAD, ROCKET, UPAY"
        object artisanMetadata "isCustomOrderAvailable, portfolioId"
    }
    PRODUCT {
        ObjectId _id PK
        ObjectId artisan FK
        string title
        string category
        object price "amount, currency"
        number stockQuantity
        number reservedQuantity
        number soldQuantity
        boolean isCustomOrderEnabled
    }
    ORDER {
        ObjectId _id PK
        string code
        ObjectId buyerId FK
        array items "productId, artisanId, qty"
        object shippingAddress
        string paymentMethod "COD, ONLINE"
        string paymentStatus "PENDING, PAID, FAILED"
        ObjectId[] shipmentIds FK
    }
    CUSTOM_ORDER {
        ObjectId _id PK
        ObjectId buyerId FK
        ObjectId activeArtisanId FK
        object customization "text, designFiles, designState"
        array proposals "artisanId, price, delivery, status"
        array milestones "title, status, dueAt"
        string status
    }
    CHAT_THREAD {
        ObjectId _id PK
        string type
        ObjectId[] participantIds FK
        ObjectId customOrderId FK
        date lastMessageAt
    }
    CHAT_MESSAGE {
        ObjectId _id PK
        ObjectId threadId FK
        ObjectId senderId FK
        string content
        array attachments
        boolean isSystem
    }
    REVIEW {
        ObjectId _id PK
        ObjectId reviewerId FK
        string subjectType
        ObjectId subjectId
        number rating
    }
    NOTIFICATION {
        ObjectId _id PK
        ObjectId userId FK
        string type
        string title
        boolean isRead
    }
    FRAUD_ALERT {
        ObjectId _id PK
        string entityType "ORDER, PAYMENT"
        ObjectId entityId
        number riskScore
        string status
    }
```

> **Note on `LoanApplication`:** Included in `FunctionalRequirements.md` (Module 4: Microfinance Inclusion), while `src/model/LoanApplication.ts` was removed in the `0016633` codebase refactor.



5. # **User Interface Design** {#user-interface-design}

Our User Interface (UI) design focuses on creating an intuitive, accessible, and visually appealing experience for our diverse user base, which includes rural artisans and global buyers. We utilized **Figma** to prototype and iterate on our designs before implementation. The design system emphasizes clarity, using a consistent color palette (Emerald Green for primary actions) and typography to guide user interactions.

**Figma Project Link:** [Add Figma Project Link Here]

### Low-Fidelity Wireframe Diagram (Current Application Pages)

![KarigorHaat Low-Fidelity UI Wireframe Diagram](docs/diagrams/wireframe-diagram.png)

*Diagram file: `docs/diagrams/wireframe-diagram.png` (exported from current Next.js App Router pages).*

1. **Landing Page (`src/app/(main)/page.tsx`)**: Top `PublicNavbar`, Hero Banner (`DynamicHero` / `DefaultHero`), `CategoryGrid` (Jamdani, Nakshi Kantha, Shital Pati, Terracotta), Mission & Feature sections (`StaticSections`), and Footer.
2. **Buyer & Artisan Registration (`src/app/(auth)/signup/page.tsx`, `src/app/(auth)/signup-artisan/page.tsx`)**: Buyer simplified email/mobile signup and Artisan MFS-linked mobile registration with OTP verification and NID KYC flow (`/kyc-verification`).
3. **Product Marketplace (`src/app/(main)/products/page.tsx`)**: Search bar, sort selector, grid/list toggle, active filter chips, sidebar filters (Category, Subcategory, BD Geo Division/District, Price Range, In Stock), and product cards.
4. **Custom Order Chat (`src/app/(main)/chat/[threadId]/page.tsx`, `src/components/chat/ChatWindow.tsx`)**: Order summary & reference attachments sidebar, real-time message thread (Socket.IO + polling), inline `QuoteCard` proposals (Accept/Revision/Reject), and file attachment input bar.
5. **Artisan Dashboard (`src/app/(artisan)/artisan/page.tsx`, `src/components/navigation/ArtisanSidebar.tsx`)**: Sidebar navigation, KYC verification status banner, 4 KPI cards (Revenue, Orders, Products, Profile Rating/Views), `ArtisanAnalytics` chart, Account Status, and Recent Reviews.

Below are the key interface designs:

### 1. Landing Page Design
This high-fidelity mockup illustrates the hero section and value proposition, designed to immediately engage visitors with high-quality imagery of artisans.
[Add Landing Page Design Screenshot]

### 2. Artisan Portfolio
The portfolio view allows artisans to showcase their craftsmanship through a gallery of past work and current listings, effectively acting as their digital storefront.
[Add Artisan Portfolio Design Screenshot]

### 3. Product Details Page
This design focuses on showcasing the product with large gallery images and a clean layout for product descriptions and artisan stories, fostering a connection between buyer and creator.
[Add Product Details Page Design Screenshot]

### 4. AI Design Studio Interface
A specialized interface for our "Design Your Own" feature, incorporating a chat-based interaction model that feels conversational and user-friendly.
[Add AI Design Studio Screenshot]

### 5. Custom Order Chat
A dedicated chat interface for custom orders, enabling direct communication between buyers and artisans to discuss requirements, share design files, and track progress.
[Add Custom Order Chat Screenshot]


6. # **Frontend Development** {#frontend-development}

The frontend of the KarigorHaat project is built using **Next.js**, a React framework that supports hybrid static and server rendering, providing an optimal user experience. Styling is handled with **Tailwind CSS**, allowing for a highly responsive and modern interface. We utilize a component-based architecture to ensure reusability and maintainability.

Key technologies include:
-   **Framework**: Next.js (React)
-   **Styling**: Tailwind CSS
-   **State Management**: Zustand & React Hooks
-   **Authentication**: NextAuth.js
-   **Icons**: Lucide React

Below are distinct code snippets representing different layers of our frontend application:

### 1. Reusable UI Component: Button (`src/components/ui/button.tsx`)
This component demonstrates our design system implementation. We use `class-variance-authority` (cva) to define multiple button variants (solid, outline, ghost) and sizes, ensuring consistent styling across the application.

[add snippet] Location: `src/components/ui/button.tsx`

### 2. Navigation Component: PublicNavbar (`src/components/navigation/PublicNavbar.tsx`)
The `PublicNavbar` is a complex interactive component that handles navigation, authentication state (login/logout/user profile), and responsiveness (mobile menu toggling). It connects to the `useCartStore` to display real-time cart item counts.

[add snippet] Location: `src/components/navigation/PublicNavbar.tsx`

### 3. Page Layout: Home Page (`src/app/(main)/page.tsx`)
This snippet shows the structure of our landing page. It uses React functional components to render sections like the Hero area, Feature grid, and Testimonials. Tailwind classes are used extensively for layout and styling without writing custom CSS files.

[add snippet] Location: `src/app/(main)/page.tsx`

### 4. Custom Hook: AI Chat Logic (`src/hooks/useAIDesignChat.ts`)
We encapsulate the complex state management for our AI Design Studio in a custom hook. This separates the business logic (messaging, API calls, error handling) from the UI component, making the code cleaner and more testable.

[add snippet] Location: `src/hooks/useAIDesignChat.ts`

### 5. Application Context Providers (`src/components/Providers.tsx`)
To manage global state such as user authentication sessions, we use a `Providers` component that wraps our entire application layout. This leverages the React Context API via `NextAuth.js`'s `SessionProvider`.

[add snippet] Location: `src/components/Providers.tsx`


7. # **User Manual** {#user-manual}

How a new user will navigate or use the system with screenshots.

8. # **Performance and Network Analysis** {#performance-and-network-analysis}

Generate Performance and Network analysis report using lighthouse DevTool. Add screenshots of the report. Also, attach a screenshot of your system in any mobile viewport. **The system UI must be responsive.** 

9. # **Github Repo \[Public\] Link** {#github-repo-[public]-link}

10. # **Link of Deployed Project** {#link-of-deployed-project}

11. # **Individual Contribution** {#individual-contribution}

| Group member \- 01 |  |
| :---- | :---- |
| Name:  | Student ID: |
| **Functional Requirements which are developed by this member:** |  |
| 1\. |  |
| 2\. |  |
| 3\. |  |
| 4\. |  |

| Group member \- 02 |  |
| :---- | :---- |
| Name:  | Student ID: |
| **Functional Requirements which are developed by this member:** |  |
| 1\. |  |
| 2\. |  |
| 3\. |  |
| 4\. |  |

| Group member \- 03 |  |
| :---- | :---- |
| Name:  | Student ID: |
| **Functional Requirements which are developed by this member:** |  |
| 1\. |  |
| 2\. |  |
| 3\. |  |
| 4\. |  |

| Group member \- 04 |  |
| :---- | :---- |
| Name:  | Student ID: |
| **Functional Requirements which are developed by this member:** |  |
| 1\. |  |
| 2\. |  |
| 3\. |  |
| 4\. |  |

12. # **References** {#references}

[image1]: <data:image/png;base64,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>
