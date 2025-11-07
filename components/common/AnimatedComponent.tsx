import React, { ReactNode } from 'react';

interface AnimatedComponentProps {
    children: ReactNode;
    className?: string;
}

const AnimatedComponent: React.FC<AnimatedComponentProps> = ({ children, className }) => {
    // This component relies on CSS keyframe animations.
    // Ensure you have `animate-fade-in` defined in your global CSS file.
    // Example:
    // @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    // .animate-fade-in { animation: fadeIn 0.5s ease-in-out; }
    const animationClasses = 'animate-fade-in';
    return (
        <div className={`${animationClasses} ${className || ''}`}>
            {children}
        </div>
    );
};

export default AnimatedComponent;
