import {ThreeDots} from "react-loader-spinner";

export const LoadingFallback = () => {
    return (
        <div className="flex justify-center items-center min-h-screen">
            <ThreeDots
                height={40}
                width={40}
                color="var(--color-primary)"
            />
        </div>
    );
}