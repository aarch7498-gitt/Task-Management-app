# TaskFlow - Task Management App

A responsive task management web app built with HTML, CSS and JavaScript.

## Features
- Sign up and log in (passwords hashed with SHA-256 + salt)
- Each user sees only their own tasks
- Create, edit, delete and track tasks (title, description, priority, due date, status)
- Three-column board: To do, In progress, Done
- Search and priority filter, progress summary
- Live updates across open browser tabs
- Responsive for phones and desktops, light and dark theme

## Run
Open `index.html` in a browser (or use VS Code Live Server).

## Note
Accounts and tasks are stored in the browser (localStorage). A backend (Spring Boot + MySQL + JWT + WebSockets) can replace this storage for real multi-user use.
