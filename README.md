# Right-Direction

A full-stack social networking application built with Next.js, Tailwind CSS, and Node.js. This repository contains the source code for both the client and server, including authentication, real-time messaging, posts, notifications, and more.

## 🚀 Features

- User registration/login/verification
- Real-time messaging and notifications via WebSockets
- Create, like, and comment on posts
- Follow/unfollow connections
- Search and profile viewing
- Settings, QA rooms, and Islamic content APIs

## 🛠️ Prerequisites

Before you begin, ensure you have the following installed:

- Node.js (>= 18.x)
- npm (comes with Node.js)
- Git (for cloning the repository)
- [Optional] A MongoDB instance (local or cloud) – the app expects a `MONGODB_URI` env variable

## 📁 Project Structure

The key folders are:

```
src/       # Next.js application and API routes
lib/       # Utility and configuration modules (auth, db, mailer, etc.)
components/ # Reusable React components
context/   # React Context providers for auth and socket
data/      # File uploads (avatars, covers, posts)
scripts/   # Helper scripts for server and proxy
server.js  # Custom server entrypoint for Next.js with socket support
```

## 🔧 Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/Right-Direction-v1.git
   cd Right-Direction-v1/nextapp
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create environment variables:**
   Copy `.env.example` (if provided) or create a new `.env` file with the following variables. **The application is configured to run on port `3001` by default.** Port 3000 is blocked unless overridden by policy:
   ```env
   PORT=3001
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   EMAIL_SERVICE=your_email_provider
   EMAIL_USER=your_email_username
   EMAIL_PASS=your_email_password
   ```

   > ⚠️ The custom server enforces port 3001 and will abort startup if `PORT=3000` unless you set `ALLOW_PORT_3000=true`.

4. **Prepare uploads directories:**
   The project uses `data/uploads` for storing avatars, covers, messages, and posts. Ensure these folders exist or run:
   ```bash
   mkdir -p data/uploads/{avatars,covers,messages,posts}
   ```

## ⚙️ Running the Application

- **Development mode:**
  ```bash
  npm run dev
  ```
  This starts the Next.js dev server with hot-reloading on `http://localhost:3000`.

- **Production build:**
  ```bash
  npm run build
  npm start
  ```

- **Alternative multi-server script (optional):**
  Use the provided `scripts/multi-server.js` and `scripts/proxy.js` if you want separate Next.js and socket servers.

## 📦 Testing

*Tests are not included in this initial commit.* Add your own test setup (Jest, Cypress, etc.) as needed.

## 🤝 Contributing

1. Fork the repository
2. Create a new branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add some feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

Please follow the existing code style and include tests where applicable.

## 📝 License

This project is licensed under the MIT License.

---

## 📘 Code Overview

Here's a high-level explanation of how the code is structured and how key parts work:

### 🔹 `server.js`
- Custom Node.js server that integrates Next.js with WebSocket support.
- Initializes Express, mounts Next's request handler, and attaches socket.io for real-time features.

### 🔹 `src/app` and UI layout
- Contains the Next.js pages and layouts for both authenticated (`(main)`) and unauthenticated (`(auth)`) views.
- Pages like `feed`, `messages`, `profile`, and others render UI components.
- Components are reusable React elements located in `src/components` (e.g. `Navbar`, `PostCard`).

### 🔹 `src/api` routes
- API endpoints used by the frontend. Organized by feature (auth, posts, messages, etc.).
- Each route file exports default handlers using Next.js route conventions.

### 🔹 `src/context`
- React contexts (`AuthContext`, `SocketContext`) provide state and behavior across the app.
- AuthContext handles user authentication, token storage, and session management.
- SocketContext sets up a shared WebSocket connection for notifications and messages.

### 🔹 `lib`
- Utility modules that encapsulate backend logic:
  - `db.js` manages MongoDB connection.
  - `auth.js` handles JWT token creation/verification and middleware.
  - `mailer.js` sends emails for verification/password reset.
  - `utils.js` contains helpers like file upload paths and date formatting.
  - `islamic-data.js` provides static content for the Islamic API.

### 🔹 `data/uploads`
- Stores user-uploaded files: avatars, cover images, messages, and posts. Handled by server-side upload endpoints.

### 🔹 `scripts`
- Helper scripts (`multi-server.js`, `proxy.js`) for running separate Next.js/socket servers during development or deployment.

### ⚙️ Flow Example
1. User visits `/login` and submits credentials.
2. Frontend calls `api/auth/login/route.js` which validates via `lib/auth.js`, returning a JWT.
3. AuthContext stores the token; user is redirected to `/feed`.
4. SocketContext establishes connection; server emits notifications through `server.js` and API routes like `api/notifications`.
5. Posting, commenting, following, etc., are handled through corresponding API routes and reflected in the UI by fetching data or listening to socket events.

---

Feel free to expand this overview with additional architectural notes as your project grows.
