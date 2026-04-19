import { writeFile } from "./sandboxManager.js";

export function generateAgentsMd(folderPath, folderContext) {
  const { purpose, files, conventions, warnings } = folderContext;
  
  let filesSection = "";
  if (files && files.length > 0) {
    filesSection = files.map(f => `- ${f.name}: ${f.description}`).join("\n");
  } else {
    filesSection = "_No files in this folder yet_";
  }

  return `# AGENTS.md — ${folderPath}
## Purpose
${purpose || "_Not specified_"}
## Files in this folder
${filesSection}
## Conventions used here
${conventions || "_No specific conventions_"}
## Do not touch
${warnings || "_None_"}
## Related folders
Auto-linked from parent AGENTS.md
`;
}

export async function writeAgentsMdForProject(sandboxId, blueprint, fileRegistry) {
  const { entities, apiEndpoints, frontendPages } = blueprint;
  
  const folderConfigs = [
    {
      path: "backend",
      context: {
        purpose: "Root backend folder containing server code and configuration",
        files: [
          { name: "package.json", description: "Backend dependencies and scripts" },
          { name: ".env", description: "Environment variables (PORT, DATABASE_URL, JWT_SECRET)" },
        ],
        conventions: [
          "Use Express.js for routing",
          "Follow MVC pattern (models in src/models, routes in src/routes)",
          "Use environment variables for configuration, never hardcode secrets",
        ],
        warnings: [
          "Do not change the server port from 5000 unless explicitly requested",
          "Do not modify the database connection logic without understanding the schema",
        ],
      },
    },
    {
      path: "backend/src",
      context: {
        purpose: "Source code for the backend application",
        files: [
          { name: "index.js", description: "Express app entry point and route assembly" },
          { name: "config/db.js", description: "Database connection configuration" },
        ],
        conventions: [
          "Use ES modules (import/export)",
          "Centralize route imports in index.js",
        ],
        warnings: [
          "Do not remove the health check endpoint",
        ],
      },
    },
    {
      path: "backend/src/models",
      context: {
        purpose: "Database models/schema definitions",
        files: entities?.map(e => ({ name: `${e.name.toLowerCase()}.js`, description: `Model for ${e.name} entity` })) || [],
        conventions: [
          "Use Mongoose for MongoDB or plain SQL for PostgreSQL",
          "Name models in singular form (User, not Users)",
          "Include validation in schemas",
        ],
        warnings: [
          "Do not change field types once the database is initialized",
        ],
      },
    },
    {
      path: "backend/src/routes",
      context: {
        purpose: "API route handlers",
        files: apiEndpoints?.map(e => ({ name: `${e.entity.toLowerCase()}Routes.js`, description: `Routes for ${e.entity} CRUD operations` })) || [],
        conventions: [
          "Follow RESTful conventions (GET/POST/PUT/DELETE)",
          "Use consistent response format: { success: boolean, data?, message? }",
          "Apply authentication middleware to protected routes",
        ],
        warnings: [
          "Do not expose sensitive endpoints without authentication",
        ],
      },
    },
    {
      path: "frontend",
      context: {
        purpose: "Root frontend folder containing React app",
        files: [
          { name: "package.json", description: "Frontend dependencies and scripts" },
          { name: "index.html", description: "HTML entry point" },
          { name: "vite.config.js", description: "Vite configuration with API proxy" },
        ],
        conventions: [
          "Use Vite for build tooling",
          "Use React with functional components and hooks",
          "Use Tailwind CSS for styling",
        ],
        warnings: [
          "Do not change the API proxy configuration",
        ],
      },
    },
    {
      path: "frontend/src",
      context: {
        purpose: "Frontend source code",
        files: [
          { name: "main.jsx", description: "React app entry point" },
          { name: "App.jsx", description: "Main app component with routing" },
          { name: "index.css", description: "Global styles and Tailwind imports" },
        ],
        conventions: [
          "Use JSX for components",
          "Use react-router-dom for routing",
        ],
        warnings: [
          "Do not modify the root element structure",
        ],
      },
    },
    {
      path: "frontend/src/components",
      context: {
        purpose: "Reusable UI components",
        files: [],
        conventions: [
          "Create small, focused components",
          "Use prop types for component interfaces",
          "Apply Tailwind classes for styling",
        ],
        warnings: [
          "Do not modify shared components used across pages without testing",
        ],
      },
    },
    {
      path: "frontend/src/pages",
      context: {
        purpose: "Page-level components",
        files: frontendPages?.map(p => ({ name: `${p.name}.jsx`, description: `Page component for ${p.name}` })) || [],
        conventions: [
          "One file per page",
          "Use semantic naming (LoginPage, DashboardPage)",
          "Fetch data in useEffect or use custom hooks",
        ],
        warnings: [
          "Do not change page routes without updating App.jsx",
        ],
      },
    },
  ];

  for (const config of folderConfigs) {
    const content = generateAgentsMd(config.path, config.context);
    const filePath = `${config.path}/AGENTS.md`;
    writeFile(sandboxId, filePath, content);
    console.log(`AGENTS.md written: ${filePath}`);
  }
}