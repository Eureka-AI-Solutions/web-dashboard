import { motion } from "framer-motion";
import { Button } from "antd";
import { useRouteError, useNavigate, isRouteErrorResponse } from "react-router-dom";

const RouteErrorBoundary = () => {
    const error = useRouteError();
    const navigate = useNavigate();

    let title = "Something went wrong";
    let message = "An unexpected error occurred. Please try again.";

    if (isRouteErrorResponse(error)) {
        title = `${error.status}`;
        message = error.statusText || message;
    } else if (error instanceof Error && import.meta.env.DEV) {
        message = error.message;
    }

    return (
        <div className="flex flex-col justify-center items-center min-h-screen px-4 text-center">
            <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="text-5xl font-bold tracking-tight bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent"
            >
                {title}
            </motion.h1>

            <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="mt-4 text-lg opacity-70 text-[var(--color-text)] max-w-md break-words"
            >
                {message}
            </motion.p>

            <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="mt-10 flex gap-3"
            >
                <Button
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 rounded-xl font-medium"
                >
                    Reload page
                </Button>
                <Button
                    type="primary"
                    onClick={() => navigate("/")}
                    className="px-6 py-3 rounded-xl font-medium"
                >
                    Go home
                </Button>
            </motion.div>
        </div>
    );
};

export default RouteErrorBoundary;
