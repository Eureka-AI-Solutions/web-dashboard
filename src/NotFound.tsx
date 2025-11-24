import { motion } from "framer-motion";
import { Button } from "antd";
import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <div className="flex flex-col justify-center items-center min-h-screen px-4 text-center">
            <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="text-7xl font-bold tracking-tight bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent"
            >
                404
            </motion.h1>

            <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="mt-4 text-lg opacity-70"
                style={{ color: "var(--color-text)" }}
            >
                Oops! The page you're looking for doesn't exist.
            </motion.p>

            <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="mt-10"
            >
                <Link to="/login">
                    <Button
                        type="primary"
                        className="px-8 py-3 rounded-xl text-lg font-medium"
                    >
                        Go to Login
                    </Button>
                </Link>
            </motion.div>
        </div>
    );
};

export default NotFound;
