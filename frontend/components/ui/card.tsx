import * as React from 'react';
import { cn } from '../../lib/utils';

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    variant?: 'default' | 'elevated' | 'glass' | 'glow' | 'outline';
  }
>(({ className, variant = 'default', ...props }, ref) => {
  const variants = {
    default:
      'bg-gradient-to-b from-white/[0.03] to-transparent border-white/[0.06] shadow-xl shadow-black/20',
    elevated:
      'bg-gradient-to-br from-white/[0.05] via-white/[0.02] to-transparent border-white/[0.08] shadow-2xl shadow-black/30 hover:shadow-cyan-500/5',
    glass: 'glass-card',
    glow: 'bg-gradient-to-b from-white/[0.03] to-transparent border-cyan-500/20 shadow-xl shadow-cyan-500/5 hover:shadow-cyan-500/10 hover:border-cyan-500/30',
    outline: 'bg-transparent border-white/10 hover:border-white/20',
  };

  return (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border backdrop-blur-sm transition-all duration-300',
        variants[variant],
        className
      )}
      {...props}
    />
  );
});
Card.displayName = 'Card';

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-2 p-6 pb-4', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn('text-xl font-bold tracking-tight text-white', className)}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-muted-foreground leading-relaxed', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

// Premium Card with animated border
const CardPremium = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    glowColor?: 'cyan' | 'purple' | 'gold';
  }
>(({ className, glowColor = 'cyan', children, ...props }, ref) => {
  const glowColors = {
    cyan: 'from-cyan-500/30 via-blue-500/20 to-transparent',
    purple: 'from-purple-500/30 via-pink-500/20 to-transparent',
    gold: 'from-amber-500/30 via-orange-500/20 to-transparent',
  };

  return (
    <div
      ref={ref}
      className={cn(
        'relative group rounded-2xl p-[1px] transition-all duration-500',
        className
      )}
      {...props}
    >
      {/* Animated gradient border */}
      <div
        className={cn(
          'absolute inset-0 rounded-2xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500',
          glowColors[glowColor]
        )}
      />

      {/* Glow effect */}
      <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Card content */}
      <div className="relative rounded-2xl bg-gradient-to-b from-neutral-900/95 to-neutral-950/95 border border-white/[0.05] backdrop-blur-xl overflow-hidden">
        {children}
      </div>
    </div>
  );
});
CardPremium.displayName = 'CardPremium';

// Stats Card
const CardStats = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    icon?: React.ComponentType<{ className?: string }>;
    label: string;
    value: string | number;
    trend?: string;
    trendUp?: boolean;
  }
>(
  (
    { className, icon: Icon, label, value, trend, trendUp = true, ...props },
    ref
  ) => (
    <Card ref={ref} variant="elevated" className={cn('', className)} {...props}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {label}
            </p>
            <p className="text-3xl font-bold text-white">{value}</p>
            {trend && (
              <p
                className={cn(
                  'text-xs font-medium flex items-center gap-1',
                  trendUp ? 'text-emerald-400' : 'text-red-400'
                )}
              >
                {trendUp ? '↑' : '↓'} {trend}
              </p>
            )}
          </div>
          {Icon && (
            <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/10 border border-cyan-500/10">
              <Icon className="h-5 w-5 text-cyan-400" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
);
CardStats.displayName = 'CardStats';

export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPremium,
  CardStats,
  CardTitle,
};
