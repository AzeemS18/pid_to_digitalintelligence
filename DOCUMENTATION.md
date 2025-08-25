# P&ID Decoder Documentation

## 1. Introduction

The P&ID Decoder is an advanced web application designed to assist process engineers, maintenance teams, and safety compliance officers by leveraging AI to analyze, generate, and interact with Piping and Instrumentation Diagrams (P&IDs). The tool streamlines workflows, reduces manual effort, enhances accuracy, and provides powerful interactive capabilities for diagram maintenance and troubleshooting.

This document provides a comprehensive overview of the project's features, architecture, and technical implementation.

## 2. Core Features

The application is built around a set of powerful, AI-driven features:

-   **Analyze Existing Diagrams**: Users can upload P&ID diagrams in various image formats (PNG, JPG, etc.) or other document types. The AI analyzes the diagram to:
    -   Identify and list all components (pumps, valves, sensors, etc.).
    -   Trace and list all connections (pipelines, signal lines).
    -   Generate a human-readable summary of the process.
    -   Assess the diagram for logical errors, safety issues, and standards compliance.
    -   Provide a quality rating for the uploaded diagram.
    -   Create a highlighted version of the image showing the location of all identified components.

-   **Generate New Diagrams**: Users can describe a process using natural language. The AI interprets the description and generates a standards-compliant P&ID diagram from scratch. The generated diagram is then automatically analyzed, providing the same comprehensive report as an uploaded diagram.

-   **Interactive Diagram Editing**: Users can make changes to any existing or generated diagram by providing natural language commands (e.g., "add a bypass line around the pump," "change the temperature sensor to a pressure sensor"). The AI modifies the diagram's underlying data model, generates a new image, and re-analyzes it.

-   **Maintenance & Troubleshooting Chatbot**: Every analysis report is paired with an interactive chatbot. This AI assistant has full context of the specific P&ID being viewed and can answer questions related to:
    -   Troubleshooting steps for equipment failures.
    -   Standard maintenance procedures.
    -   Details about specific components in the diagram.

-   **Process Simulation**: Users can run a visual simulation on the diagram. The AI generates plausible operational data (pressure, temperature, flow rates) and overlays it on the diagram, with gentle animations to draw attention to key data points.

-   **Comprehensive Data Export**: Users can download the results of the analysis in multiple formats:
    -   **PDF Report**: A full, multi-page report containing the diagram image and all analysis data (summary, issues, component lists, etc.).
    -   **CSV Export**: A simple list of all identified components.
    -   **DEXPI (XML & JSON)**: The raw, structured data of the diagram in the industry-standard DEXPI format, allowing for integration with other engineering software.

## 3. Technology Stack

The application is built with a modern, robust technology stack:

-   **Framework**: [Next.js](https://nextjs.org/) (with App Router)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **AI/Generative Toolkit**: [Firebase Genkit](https://firebase.google.com/docs/genkit)
-   **Generative AI Model**: [Google Gemini](https://deepmind.google.com/technologies/gemini/) (used for analysis, generation, and chat)
-   **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
-   **Animations**: [Framer Motion](https://www.framer.com/motion/)

## 4. Architecture

The project follows a component-based architecture, with a clear separation between the UI, server-side logic (server actions), and the AI capabilities (Genkit flows).

### 4.1. File Structure

-   `src/app/`: Contains the main pages and routing for the application, following the Next.js App Router convention.
    -   `layout.tsx`: The root layout of the application.
    -   `page.tsx`: The main landing page.
    -   `tool/page.tsx`: The main page for the decoder/generator tool.
    -   `actions.ts`: Contains all Next.js Server Actions that handle form submissions and orchestrate calls to the AI flows.
-   `src/components/`: Contains all reusable React components.
    -   `ui/`: Auto-generated ShadCN UI components (Button, Card, etc.).
    -   `pid-decoder.tsx`: Handles the diagram upload and analysis workflow.
    -   `pid-generator.tsx`: Handles the diagram generation workflow.
    -   `report-display.tsx`: A key component that displays all analysis results, including the diagram, tables, chatbot, and editor.
    -   `chatbot.tsx`, `diagram-editor.tsx`, `simulation-display.tsx`: Sub-components used within `report-display`.
-   `src/ai/`: Contains all Genkit-related code.
    -   `genkit.ts`: Initializes and configures the global Genkit AI object.
    -   `flows/`: Contains all the individual Genkit flows that define the AI's capabilities.
        -   `extract-pid-data.ts`: Analyzes an uploaded diagram.
        -   `generate-pid-diagram.ts`: Creates a new diagram from a description.
        -   `edit-pid-diagram.ts`: Modifies an existing diagram.
        -   `troubleshoot-pid.ts`: Powers the chatbot.
        -   `highlight-components.ts`: Draws bounding boxes on the diagram image.
        -   `simulate-pid.ts`: Generates data for the simulation overlay.

### 4.2. How AI Flows Work (Example: Diagram Analysis)

1.  **User Action**: The user uploads an image in `pid-decoder.tsx`.
2.  **Server Action**: The form submission triggers the `handleExtractData` server action in `src/app/actions.ts`.
3.  **Data Preparation**: The action converts the uploaded file into a Base64-encoded data URI.
4.  **Genkit Flow Invocation**: The action calls the `extractPidData` function from `src/ai/flows/extract-pid-data.ts`.
5.  **AI Prompt**: The flow executes a prompt to the Gemini model, providing the image and a detailed set of instructions for analysis. The prompt asks for the output to be structured according to a Zod schema.
6.  **AI Response**: The model returns a structured JSON object containing the summary, component list, connections, issues, and DEXPI data.
7.  **Secondary Flow (Highlighting)**: The `handleExtractData` action then calls the `highlightComponents` flow, providing it with the original image and the component bounding box data. This flow uses the Gemini image generation model to draw highlights on the diagram.
8.  **Return to Client**: The server action returns the complete analysis payload (including the highlighted image URL) to the client.
9.  **UI Update**: The `pid-decoder.tsx` component receives the new state and passes it to `report-display.tsx`, which renders the full report.

## 5. Getting Started (For Developers)

To run this project locally, follow these steps:

1.  **Prerequisites**:
    -   Node.js (v18 or later)
    -   npm or yarn

2.  **Clone the Repository**:
    ```bash
    git clone <repository-url>
    cd <project-directory>
    ```

3.  **Install Dependencies**:
    ```bash
    npm install
    ```

4.  **Set Up Environment Variables**:
    -   Create a new file named `.env` in the root of the project.
    -   Obtain a Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
    -   Add your API key to the `.env` file:
        ```
        GEMINI_API_KEY=your_api_key_here
        ```

5.  **Run the Development Server**:
    ```bash
    npm run dev
    ```

    The application will be available at `http://localhost:3000`.
