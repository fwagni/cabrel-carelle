import { Link } from 'react-router-dom';
import { useSettings } from '../../lib/useSettings';
import { fmtTicketDate } from '../../lib/format';
import { monogram } from '../../lib/theme';
import { ArchMark } from '../../components/Ornament';

export default function HomePage() {
  const { settings } = useSettings();
  const couple = settings?.couple_names || 'Cabrel & Carelle';
  const [a, b] = couple.split('&').map((s) => s.trim());
  return (
    <div className="invite tpl-indigo invite--center">
      <main className="home">
        <ArchMark text={monogram(couple)} />
        <h1 className="home__names">
          {a}
          {b && <em> &amp; </em>}
          {b}
        </h1>
        {settings?.wedding_date && <p className="home__date">{fmtTicketDate(settings.wedding_date)}</p>}
        <p className="home__text">
          Vous avez reçu une invitation ? Ouvrez directement le lien personnel reçu par message.
          <br />
          <span lang="en">Received an invitation? Open the personal link sent to you.</span>
        </p>
        <Link className="home__staff" to="/admin">Espace organisateurs</Link>
      </main>
    </div>
  );
}
