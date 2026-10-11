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
const QuizList = lazy(() => import("./components/quiz/QuizList.tsx"));
const QuizPage = lazy(() => import("./components/quiz/QuizPage.tsx"));
const ChatArea = lazy(() => import("./components/chat/ChatArea.tsx"));
const Profile = lazy(() => import("./components/Profile.tsx"));
const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard.tsx"));
const MainLayout = lazy(() => import("./components/MainLayout.tsx"));
const NotFound = lazy(() => import("./NotFound.tsx"));
const RouteErrorBoundary = lazy(() => import("./components/shared/RouteErrorBoundary.tsx"));

const errorElement = <RouteErrorBoundary/>;

const router = createBrowserRouter([
    {path: "/login", element: <Login/>, errorElement},
    {path: "/signup", element: <SignUp/>, errorElement},
    {path: "/forgot", element: <ForgotPassword/>, errorElement},
    {path: "/reset-password", element: <ResetPassword/>, errorElement},

    {
        path: "/",
        element: <MainLayout/>,
        errorElement,
        children: [
            { index: true, element: <Navigate to="chat" replace /> },
            {path: "chat", element: <ChatArea/>, errorElement},
            {path: "chat/:chatId", element: <ChatArea/>, errorElement},
            {path: "documents", element: <Documents/>, errorElement},
            {path: "quizzes", element: <QuizList/>, errorElement},
            {path: "quizzes/:id", element: <QuizPage/>, errorElement},
            {path: "profile", element: <Profile/>, errorElement},
            {path: "admin", element: <AdminDashboard/>, errorElement},
        ]
    },

    {path: "/verify-email", element: <VerifyEmail/>, errorElement},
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
