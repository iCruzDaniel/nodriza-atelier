import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
}

export default function Link({ href, onClick, children, ...props }: LinkProps) {
  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      props.target
    ) {
      return;
    }

    const destination = new URL(href, window.location.href);
    if (destination.origin !== window.location.origin) return;

    event.preventDefault();
    window.history.pushState(null, "", `${destination.pathname}${destination.search}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  return (
    <a {...props} href={href} onClick={navigate}>
      {children}
    </a>
  );
}
