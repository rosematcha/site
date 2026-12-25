import { icon, type IconName } from "@rosematcha/design/icons";

export function Icon({ name }: { name: IconName }) {
  return (
    <span
      aria-hidden="true"
      className="rm-ic"
      dangerouslySetInnerHTML={{ __html: icon(name) }}
      style={{ display: "contents" }}
    />
  );
}
