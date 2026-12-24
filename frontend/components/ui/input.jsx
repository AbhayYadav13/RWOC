import * as React from "react"
import { cn } from "../../lib/utils"

const Input = React.forwardRef(({ className, type, icon: Icon, error, ...props }, ref) => {
  return (
    <div className="relative w-full">
      {Icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
          <Icon className="h-4 w-4" />
        </div>
      )}
      <input
        type={type}
        className={cn(
          // Base styles
          "flex h-11 w-full rounded-xl border bg-white/[0.02] px-4 py-2.5 text-sm text-white",
          "transition-all duration-300 ease-out",
          // Border styles
          "border-white/10",
          // Placeholder
          "placeholder:text-muted-foreground/60",
          // Focus styles
          "focus:outline-none focus:border-cyan-500/50 focus:bg-white/[0.04]",
          "focus:ring-2 focus:ring-cyan-500/20 focus:ring-offset-0",
          // Hover styles
          "hover:border-white/20 hover:bg-white/[0.03]",
          // Disabled styles
          "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white/[0.02] disabled:hover:border-white/10",
          // File input styles
          "file:border-0 file:bg-cyan-500/10 file:text-cyan-400 file:text-sm file:font-medium",
          "file:mr-4 file:py-2 file:px-4 file:rounded-lg file:cursor-pointer",
          "file:hover:bg-cyan-500/20 file:transition-colors",
          // Error styles
          error && "border-red-500/50 focus:border-red-500/70 focus:ring-red-500/20",
          // Icon padding
          Icon && "pl-10",
          className
        )}
        ref={ref}
        {...props}
      />
      {/* Glow effect on focus */}
      <div className="absolute inset-0 rounded-xl pointer-events-none opacity-0 peer-focus:opacity-100 transition-opacity duration-300">
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-500/10 blur-xl" />
      </div>
    </div>
  )
})
Input.displayName = "Input"

// Search Input variant
const SearchInput = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <div className="relative w-full">
      <svg
        className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="search"
        className={cn(
          "flex h-10 w-full rounded-xl border bg-white/[0.02] pl-10 pr-4 py-2 text-sm text-white",
          "transition-all duration-300",
          "border-white/10 placeholder:text-muted-foreground/60",
          "focus:outline-none focus:border-cyan-500/50 focus:bg-white/[0.04]",
          "focus:ring-2 focus:ring-cyan-500/20",
          "hover:border-white/20",
          className
        )}
        ref={ref}
        {...props}
      />
    </div>
  )
})
SearchInput.displayName = "SearchInput"

// Textarea component
const Textarea = React.forwardRef(({ className, error, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[120px] w-full rounded-xl border bg-white/[0.02] px-4 py-3 text-sm text-white",
        "transition-all duration-300 resize-none",
        "border-white/10 placeholder:text-muted-foreground/60",
        "focus:outline-none focus:border-cyan-500/50 focus:bg-white/[0.04]",
        "focus:ring-2 focus:ring-cyan-500/20",
        "hover:border-white/20 hover:bg-white/[0.03]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-red-500/50 focus:border-red-500/70 focus:ring-red-500/20",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = "Textarea"

// Form Label
const Label = React.forwardRef(({ className, required, children, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "text-sm font-medium text-white/80 leading-none",
      "peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
      className
    )}
    {...props}
  >
    {children}
    {required && <span className="text-red-400 ml-1">*</span>}
  </label>
))
Label.displayName = "Label"

// Form Group
const FormGroup = ({ className, label, required, error, helperText, children, ...props }) => (
  <div className={cn("space-y-2", className)} {...props}>
    {label && (
      <Label required={required}>{label}</Label>
    )}
    {children}
    {(error || helperText) && (
      <p className={cn(
        "text-xs",
        error ? "text-red-400" : "text-muted-foreground"
      )}>
        {error || helperText}
      </p>
    )}
  </div>
)

export { FormGroup, Input, Label, SearchInput, Textarea }
