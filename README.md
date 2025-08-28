# Simple Recipe Book

## Overview
The Simple Recipe Book is a full-stack web application that allows users to register, log in, and manage their own recipes. Users can create, view, edit, and delete recipes. All users, including unauthenticated ones, can view a list of all recipes and the details of any specific recipe.

## Features
- User registration and authentication
- Create, read, update, and delete (CRUD) operations for recipes
- Search and filter recipes by title, ingredients, and cooking time
- Responsive design with Bootstrap
- Global notification system using React Toastify

## Technologies Used
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Frontend**: React, React Router, Axios, Bootstrap

## Setup Instructions

### Prerequisites
- Node.js and npm installed on your machine
- MongoDB server running locally or a MongoDB Atlas account

### Environment Variables
Create a `.env` file in the `backend` directory with the following variables:

```
MONGO_URI=mongodb://localhost:27017/simple-recipe-book
JWT_SECRET=your_jwt_secret
PORT=5000
```

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd simple-recipe-book
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

## Running the Application

### Running the Backend Server
1. **Navigate to the backend directory**
   ```bash
   cd backend
   ```

2. **Start the server**
   ```bash
   npm run dev
   ```
   The backend server will start on `http://localhost:5000`.

### Running the Frontend Application
1. **Navigate to the frontend directory**
   ```bash
   cd frontend
   ```

2. **Start the React application**
   ```bash
   npm start
   ```
   The frontend application will start on `http://localhost:3000`.

## Additional Notes
- Ensure your MongoDB server is running before starting the backend server.
- The application uses JWT for authentication, ensure `JWT_SECRET` is set in your environment variables.
- For any issues, please check the console for error messages and ensure all dependencies are installed correctly. 