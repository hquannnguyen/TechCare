export default function PageHeading({title,description,children}) {
  return <header className="page-heading"><div className="min-w-0"><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children&&<div className="page-actions">{children}</div>}</header>;
}
