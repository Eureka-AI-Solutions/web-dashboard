import {createBrowserRouter, Navigate, RouterProvider} from 'react-router-dom'
import {ThemeProvider} from "./providers/ThemeProvider.tsx";
import {lazy, Suspense} from "react";
import {LoadingFallback} from "./components/shared/LoadingFallback.tsx";
import {ModalProvider} from "./providers/ConfirmModalProvider.tsx";

const Login = lazy(() => import("./components/auth/Login.tsx"));
const SignUp = lazy(() => import("./components/auth/SignUp.tsx"));
const ForgotPassword = lazy(() => import("./components/auth/reset-password/ForgotPassword.tsx"));
const ResetPassword = lazy(() => import("./components/auth/reset-password/ResetPassword.tsx"));
const VerifyEmail = lazy(() => import("./components/auth/VerifyEmail.tsx"));
const Documents = lazy(() => import("./components/documents/Documents.tsx"));
const ChatArea = lazy(() => import("./components/chat/ChatArea.tsx"));
const Profile = lazy(() => import("./components/Profile.tsx"));
const MainLayout = lazy(() => import("./components/MainLayout.tsx"));
const NotFound = lazy(() => import("./NotFound.tsx"));

const router = createBrowserRouter([
    {path: "/login", element: <Login/>},
    {path: "/signup", element: <SignUp/>},
    {path: "/forgot", element: <ForgotPassword/>},
    {path: "/reset-password", element: <ResetPassword/>},

    {
        path: "/",
        element: <MainLayout/>,
        children: [
            { index: true, element: <Navigate to="chat" replace /> },
            {path: "chat", element: <ChatArea/>},
            {path: "chat/:chatId", element: <ChatArea/>},
            {path: "documents", element: <Documents/>},
            {path: "profile", element: <Profile/>},
        ]
    },

    {path: "/verify-email", element: <VerifyEmail/>},
    {path: "*", element: <NotFound/>},
]);

function App() {
    return (
        <ThemeProvider>
            <ModalProvider>
                <Suspense fallback={<LoadingFallback/>}>
                    <RouterProvider router={router}/>
                </Suspense>
            </ModalProvider>
        </ThemeProvider>
    )
}

export default App
