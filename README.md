# Somewhere in December

### A little corner of the internet where Christmas never ends. 

**Somewhere in December** is an interactive Christmas-themed experience built to bring a little festive cheer to the internet. It is a cozy digital Christmas wonderland where visitors can take pictures at a festive photo booth, send anonymous letters to the world, discover messages left by other visitors, and, most importantly, decorate their very own Christmas tree.

The idea is simple: Christmas is about creating memories, sharing kindness, and making someone smile. This website brings those little traditions into one interactive space, allowing people to celebrate together, even when they are miles apart.

**Come for the Christmas magic. Stay for the little surprises.**

---

## Project Demo

Want to experience Somewhere in December before stepping into the website?

Watch the project demonstration to explore the Christmas photo booth, anonymous post office, shared letter box, customizable Christmas tree, and the little surprises hidden throughout the experience.

**YouTube Demo:** [https://youtu.be/sDw-7PPNIpg](https://youtu.be/sDw-7PPNIpg)

**Live Website:** [https://somewhere-in-december26.netlify.app](https://somewhere-in-december26.netlify.app)

---

## A Walk Through the Christmas Wonderland

The website is designed around four interactive experiences, each inspired by a familiar Christmas tradition.

### 1. The Christmas Photo Booth

Capture a little Christmas memory!

Step into the festive photo booth and take pictures using your device's camera. It's a playful space to capture the moment, experiment with poses, and keep a little piece of the Christmas spirit.

- Uses the device camera for a live photo preview.
- Allows visitors to capture their own pictures.
- The photo booth operates entirely in the browser.
- Photos stay on the visitor's device and are not uploaded to the website or stored on the backend.

Whether it's a silly pose, a festive smile, or a picture with your favorite Christmas accessory, the photo booth is there to make memories.

### 2. The Post Office — Write a Letter to the World

Sometimes, the best Christmas gifts are words.

The Christmas Post Office gives visitors a place to write anonymous letters to the world. These could be wishes, little thoughts, words of encouragement, festive greetings, or messages that someone out there might need to hear.

Visitors can write a subject and a short message before sending their letter into the digital post office.

- No account creation or login required.
- Letters are submitted anonymously.
- Messages are validated and checked through a profanity filter before being stored.
- Letters are shared with other visitors through the letter box.

It's a small reminder that even a message from a stranger can make someone's day a little brighter.

### 3. The Letter Box — Read Letters from Others

Every letter has a story, and the letter box brings them together.

Visitors can explore messages left by people from different places, read their wishes, discover kind thoughts, and experience a little collective Christmas spirit.

The letter box retrieves shared letters from the backend, meaning a letter posted by one visitor can be read by someone else on a completely different device.

No usernames. No profiles. Just messages from people around the world.

### 4. Your Very Own Christmas Tree

The heart of Somewhere in December is its Christmas tree.

Every visitor gets to decorate their own tree using a variety of festive decorations. From ornaments to other Christmas embellishments, the experience is designed to let people personalize their tree and make it their own.

- Choose from a variety of decorations.
- Arrange ornaments on the tree.
- Experiment with different combinations.
- Create a Christmas tree that reflects your own festive style.

Unlike the shared letter box, the tree is a personal creative space. Your decorations and preferences are maintained locally in your browser, so your little Christmas corner feels like your own.

**Because no two Christmas trees should have to look alike.**

### 5. A Little Surprise from the Elves!

And just when you think you've explored everything, there's one more little surprise.

Look towards the **bottom-right corner of the website** and find the snowman. Try hovering your cursor over it!

The elves have left a little something behind for curious visitors. It's a tiny interactive Easter egg, included to make the experience feel a little more magical.

After all, Christmas is always better with a few surprises.

---

## How It Works — Under the Hood

Somewhere in December combines a browser-based interactive frontend with a serverless AWS backend.

The frontend handles the visual experience, animations, camera interactions, decorations, and user interactions. AWS powers the shared letter-posting functionality, allowing messages to be stored and retrieved across devices.

### System Architecture

```mermaid
flowchart TB
    U["Visitors"]
    subgraph FE["Frontend — Netlify"]
        UI["Christmas Website<br/>HTML, CSS and JavaScript"]
        CAM["Photo Booth<br/>Browser Camera API"]
        TREE["Christmas Tree<br/>Local Decorations"]
        LOCAL["Browser LocalStorage<br/>Preferences and Local State"]
    end

    subgraph AWS["AWS Backend — ap-south-1"]
        API["Amazon API Gateway<br/>HTTP API"]
        L["AWS Lambda<br/>Node.js 26"]
        D[("Amazon DynamoDB<br/>Letters Table")]
    end

    U --> UI
    UI --> CAM
    UI --> TREE
    TREE <--> LOCAL
    UI -->|"GET /letters<br/>POST /letters"| API
    API --> L
    L <--> D
    D --> L
    L --> API
    API --> UI
```

### Frontend Hosting — Netlify

The frontend is hosted on **Netlify**, which serves the website over HTTPS.

Netlify hosts the self-contained `index.html` file containing the website's HTML, CSS, and JavaScript.

**Live website:** https://somewhere-in-december26.netlify.app

The frontend is responsible for:

- Rendering the Christmas-themed interface.
- Managing the photo booth and browser camera interactions.
- Handling Christmas tree decorations.
- Managing local preferences and browser-side interactions.
- Communicating with the AWS backend to post and retrieve letters.

HTTPS is particularly important because modern browsers require a secure context for camera access.

### Backend Infrastructure — Amazon Web Services

The backend is hosted on AWS in the **Asia Pacific (Mumbai) region — ap-south-1**.

Three primary AWS services work together to power the shared letter system.

#### 1. Amazon API Gateway

**Purpose: API entry point and request routing**

Amazon API Gateway provides an HTTP API through which the frontend communicates with the backend.

It exposes two main endpoints:

| Method | Endpoint | Function |
|---|---|---|
| GET | `/letters` | Retrieves shared letters |
| POST | `/letters` | Submits a new letter |

API Gateway forwards these requests to the Lambda function.

It also handles Cross-Origin Resource Sharing (CORS), allowing the Netlify-hosted frontend to communicate with the AWS backend securely from a different domain.

#### 2. AWS Lambda

**Purpose: Serverless backend processing**

The backend logic is implemented in Node.js and deployed as an AWS Lambda function.

The Lambda function handles the actual letter-processing workflow:

- Receives requests from API Gateway.
- Validates incoming letter data.
- Checks message content using the `bad-words` profanity-filtering package.
- Generates unique identifiers and timestamps for letters.
- Stores new letters in DynamoDB.
- Retrieves existing letters when requested.

The backend also enforces basic input constraints:

| Validation | Limit |
|---|---|
| Subject | 1–40 characters |
| Message | 1–200 characters |
| Message word count | Maximum 20 words |
| Request body | Maximum 4 KB |

The Lambda function uses the AWS SDK for JavaScript (v3) to interact with DynamoDB.

Because Lambda is serverless, there is no continuously running application server to maintain.

#### 3. Amazon DynamoDB

**Purpose: Persistent storage for shared letters**

Amazon DynamoDB is the NoSQL database used to store letters submitted through the website.

The table is named `Letters` and uses a composite primary key:

| Attribute | Role |
|---|---|
| `PK` | Partition key |
| `SK` | Sort key |

Letters are stored using a shared partition key (`PUBLIC`) and a unique sort key based on their creation timestamp and ID.

Each letter contains:

- Unique letter ID
- Subject
- Message
- Creation timestamp
- Partition key
- Sort key

The letter box retrieves the latest letters through a DynamoDB query.

This makes the letter-posting experience genuinely shared: messages are not restricted to one browser or one device.

---

## Letter Posting — Request Flow

The following diagram illustrates what happens when someone sends a letter.

```mermaid
sequenceDiagram
    participant V as Visitor
    participant F as Netlify Frontend
    participant A as API Gateway
    participant L as AWS Lambda
    participant D as DynamoDB

    V->>F: Write and submit a letter
    F->>A: POST /letters
    A->>L: Forward request
    L->>L: Validate input
    L->>L: Apply profanity filter
    L->>D: Store letter
    D-->>L: Confirm storage
    L-->>A: Return response
    A-->>F: Return result
    F-->>V: Show successful submission
```

When another visitor opens the letter box, the frontend sends a `GET /letters` request. API Gateway invokes Lambda, Lambda queries DynamoDB, and the retrieved letters are returned to the browser.

---

## Privacy and Data Handling

The project was designed to keep the experience simple and anonymous.

| Feature | Data handling |
|---|---|
| Photo Booth | Camera interactions happen in the browser; photos are not uploaded to the backend. |
| Post Office | No account or login is required. |
| Letters | Submitted messages are stored in DynamoDB and shared with visitors. |
| Christmas Tree | Decorations and preferences are maintained locally in the browser. |
| Music and Sound Effects | Preferences are stored locally in the browser. |

The website does not require visitors to create profiles or provide personal identity information to participate.

**A note on anonymous posting:** Anonymous submissions can still be misused. Input validation and profanity filtering provide basic safeguards, but production-scale deployment would benefit from additional server-side rate limiting and anti-bot protection.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Frontend Hosting | Netlify |
| Camera | Browser MediaDevices API |
| Local Persistence | Browser LocalStorage |
| Backend Runtime | Node.js 26 |
| Backend Compute | AWS Lambda |
| API Management | Amazon API Gateway (HTTP API) |
| Database | Amazon DynamoDB |
| AWS SDK | AWS SDK for JavaScript v3 |
| Content Filtering | `bad-words` |
| Backend Deployment | AWS Lambda ZIP package |

---

## Deployment Overview

The application is deployed using a hybrid hosting architecture.

| Component | Hosting / Service |
|---|---|
| Website | Netlify |
| Backend processing | AWS Lambda |
| HTTP endpoints | Amazon API Gateway |
| Persistent letter storage | Amazon DynamoDB |
| AWS Region | ap-south-1 (Mumbai) |

The S3 bucket was created during the initial AWS hosting setup, but the final live frontend is hosted on Netlify and does not depend on that bucket or CloudFront.

### Backend Configuration

The Lambda function uses the following environment variables:

| Variable | Value |
|---|---|
| `TABLE_NAME` | `Letters` |
| `ALLOWED_ORIGIN` | `https://somewhere-in-december26.netlify.app` |

These variables configure the database table and the allowed frontend origin without hardcoding deployment-specific settings into the backend.

---

## Running the Project Locally

### Prerequisites

- Node.js 22 or later
- npm
- An AWS account with access to the required services
- AWS credentials configured for local backend development

### 1. Clone the repository

```bash
git clone https://github.com/Divya-Singhal07/Winter_hacks.git
cd Winter_hacks
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Set the required environment variables:

```env
TABLE_NAME=Letters
ALLOWED_ORIGIN=http://localhost:3000
```

Use an appropriate local frontend origin if you serve the frontend through a local development server.

### 4. Configure AWS access

Ensure your local AWS credentials have the necessary DynamoDB permissions and point to the correct AWS region (`ap-south-1`).

### 5. Run the frontend

Open the root `index.html` through a local development server.

For example, with Python installed:

```bash
python3 -m http.server 3000
```

Visit:

```text
http://localhost:3000
```

The deployed Lambda backend can be used for local frontend testing once API Gateway CORS allows the local development origin.

---

## What's Next?

Somewhere in December started as a small idea: what if the internet had a place where people could go simply to enjoy Christmas?

There is room to make the experience even better:

- Server-side rate limiting and stronger spam prevention for anonymous letters.
- More Christmas tree decorations and customization options.
- Additional photo booth effects and festive frames.
- More interactive surprises hidden around the website.
- Further accessibility and mobile layout improvements.

These are opportunities to grow the experience while keeping its original purpose intact.

---

## The Thought Behind the Project

Not every website needs to solve a complicated problem. Sometimes, creating something that makes people pause, smile, and feel a little less alone is meaningful too.

Somewhere in December brings together the joy of decorating a Christmas tree, the nostalgia of taking festive pictures, and the warmth of receiving a letter from a stranger.

It's a small digital reminder that kindness can travel anywhere, that memories can be made anywhere, and that a little Christmas magic doesn't need a particular date on the calendar.

**Welcome to Somewhere in December.**

*Leave a letter. Make a memory. Decorate a tree. And don't forget to say hello to the snowman.*
