import { NewTabLink } from "../ui/NewTabLink.tsx";
import { Pouring } from "./Pouring.tsx";
import { REAL_LISTS } from "./proofs.ts";

/** The people of the demo are made up. These two lists are not. */
export function RealLists() {
  return (
    <div className="real-lists">
      <h3>
        <Pouring text="Real lists of visa offices" />
      </h3>
      <dl>
        {REAL_LISTS.map(({ office, text, links }) => (
          <div key={office}>
            <dt>
              <Pouring text={office} />
            </dt>
            <dd>
              <Pouring text={text} />
            </dd>
            <dd>
              {links.map(([what, page]) => (
                <NewTabLink key={page} href={page}>
                  {what}
                </NewTabLink>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
