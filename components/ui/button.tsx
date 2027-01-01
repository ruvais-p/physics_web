import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer shadow-xs",
  {
    variants: {
      variant: {
        default:
          "bg-cyan-accent text-white hover:bg-cyan-dark shadow-xs",
        cyan:
          "bg-cyan-accent text-white hover:bg-cyan-dark shadow-xs",
        destructive:
          "bg-heritage-red/10 hover:bg-heritage-red/20 text-heritage-red border border-heritage-red/25",
        outline:
          "border border-slate-200 bg-white hover:bg-slate-50 text-oxford",
        secondary:
          "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200",
        ghost: "hover:bg-slate-100 hover:text-oxford shadow-none text-slate-600",
        link: "text-cyan-accent underline-offset-4 hover:underline shadow-none p-0 h-auto font-medium",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-8",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
