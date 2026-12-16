import * as React from 'react';
import { cx } from './cx';

/** Product card at --r-md (law 7). Header divides; footer holds the actions, right-aligned. */
export function Card({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('card', className)} {...rest} />;
}

const isText = (n: React.ReactNode) => typeof n === 'string' || typeof n === 'number';

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Heading level when children is plain text. Default 4. */
  headingLevel?: 2 | 3 | 4;
}

export function CardHeader({ headingLevel = 4, className, children, ...rest }: CardHeaderProps) {
  // Text-only titles (including interpolated ones like `Invoices {count}`) become the heading.
  const text = Array.isArray(children) ? children.length > 0 && children.every(isText) : isText(children);
  const HeadingTag: 'h2' | 'h3' | 'h4' = headingLevel === 2 ? 'h2' : headingLevel === 3 ? 'h3' : 'h4';
  return (
    <div className={cx('hd', className)} {...rest}>
      {text ? <HeadingTag className="hd-title">{children}</HeadingTag> : children}
    </div>
  );
}

export function CardBody({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('bd', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ft', className)} {...rest} />;
}
