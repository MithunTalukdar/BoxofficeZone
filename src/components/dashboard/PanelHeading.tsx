import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description: string;
  icon: LucideIcon;
  children?: ReactNode;
};

export default function PanelHeading({ title, description, icon: Icon, children }: Props) {
  return (
    <header className="hub-panel-heading">
      <Icon aria-hidden="true" strokeWidth={1.7} />
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </header>
  );
}
