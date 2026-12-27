import { set19 } from "@/config";

export function Footer() {
  return (
    <footer className="footer">
      <p>
        Practice site for Set {set19.set}, patch {set19.patch}. All boards are simulated.
      </p>
      <p>
        ScoutLab isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot
        Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and
        all associated properties are trademarks or registered trademarks of Riot Games, Inc.
      </p>
      <p>
        ScoutLab was created under Riot Games&apos; &ldquo;Legal Jibber Jabber&rdquo; policy using assets
        owned by Riot Games. Riot Games does not endorse or sponsor this project.
      </p>
    </footer>
  );
}
