export function Pill({children,tone=""}:{children:any;tone?:string}) {
  return <span className={"status-pill "+tone}>{children}</span>;
}
