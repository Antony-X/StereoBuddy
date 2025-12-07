# StereoBuddy

An AI-powered stereometry assistant that combines interactive 3D visualization with a Gemini-powered chat interface.

## Features

- **Interactive 3D Viewport**: Visualize geometric constructions with orbit controls
- **AI Assistant**: Chat with Gemini to help solve stereometry problems
- **Bidirectional Integration**: The AI can create and modify 3D objects, and understands the current scene context
- **Clean Monochrome Design**: Professional, distraction-free interface

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure your API key:
   - Copy `.env.example` to `.env`
   - Add your Gemini API key:
     ```
     VITE_GEMINI_API_KEY=your_api_key_here
     ```

3. Start the development server:
   ```bash
   npm run dev
   ```

## Usage

Ask the assistant to help with stereometry problems:

- "Create a tetrahedron with vertices at A(0,0,0), B(2,0,0), C(1,1.7,0), and D(1,0.6,1.6)"
- "Show me a plane intersecting a line"
- "Add point P at coordinates (1, 2, 3)"
- "What's the distance between points A and B?"

## Tech Stack

- React + Vite
- Three.js + React Three Fiber
- Zustand for state management
- Gemini API for AI assistance