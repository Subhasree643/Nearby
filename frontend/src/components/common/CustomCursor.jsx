import React, { useEffect, useState } from 'react';
export const CustomCursor = () => {
    const [position, setPosition] = useState({ x: -100, y: -100 });
    const [isHovering, setIsHovering] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    useEffect(() => {
        // Only activate cursor for non-touch devices with fine pointers
        if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) {
            return;
        }
        const handleMouseMove = (e) => {
            setPosition({ x: e.clientX, y: e.clientY });
            if (!isVisible)
                setIsVisible(true);
            const target = e.target;
            if (target) {
                const isInteractive = target.closest('button') ||
                    target.closest('a') ||
                    target.closest('input') ||
                    target.closest('select') ||
                    target.closest('textarea') ||
                    target.closest('[role="button"]') ||
                    target.closest('.interactive-card');
                setIsHovering(!!isInteractive);
            }
        };
        const handleMouseLeave = () => {
            setIsVisible(false);
        };
        const handleMouseEnter = () => {
            setIsVisible(true);
        };
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        document.addEventListener('mouseleave', handleMouseLeave);
        document.addEventListener('mouseenter', handleMouseEnter);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseleave', handleMouseLeave);
            document.removeEventListener('mouseenter', handleMouseEnter);
        };
    }, [isVisible]);
    if (!isVisible)
        return null;
    return (<>
      <div className="custom-cursor-dot" style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -50%)`,
        }}/>
      <div className={`custom-cursor-ring ${isHovering ? 'hovering' : ''}`} style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -50%)`,
        }}/>
    </>);
};
