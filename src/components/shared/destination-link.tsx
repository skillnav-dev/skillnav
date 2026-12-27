import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type Props = ComponentPropsWithoutRef<"a"> & { href: string };

// A failed in-flight page segment can leave the App Router at /models/free
// with an empty main. Load the document independently of the prefetch cache.
export function DestinationLink({ href, ...props }: Props) {
  return href === "/models/free"
    ? <a href={href} {...props} />
    : <Link href={href} {...props} />;
}
