/** One home on a page of its own, at /aviso/{id} (docs/UX.md). */
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { inLanguage, useLanguage, useMessages } from '../../i18n/messages';
import { useViewState } from '../map/useViewState';
import { HomeDetail } from './HomeDetail';
import { useHome } from './useHome';

export function ListingPage() {
  const { id = '' } = useParams();
  const text = useMessages().detail;
  const language = useLanguage();
  const navigate = useNavigate();
  const { operation, selected, set } = useViewState();
  const home = useHome({ id, row: selected?.row ?? null }, operation);
  const { listing } = home;
  const map = inLanguage('/', language);

  // An address without the operation still opens a home that is only for sale.
  useEffect(() => {
    if (!listing) return;
    if (operation === 'rent' && listing.rent_price_cop === null) set('operation', 'sale');
    if (operation === 'sale' && listing.sale_price_cop === null) set('operation', 'rent');
  }, [listing, operation, set]);

  const query = new URLSearchParams({ casa: id });
  if (operation === 'sale') query.set('op', 'venta');
  if (listing?.latitude && listing.longitude) {
    query.set('pos', `17,${listing.latitude.toFixed(4)},${listing.longitude.toFixed(4)}`);
  }

  return (
    <>
      <h1>{text.title}</h1>
      <Link className="button" to={`${map}?${query.toString()}`}>
        {text.onMap}
      </Link>
      <HomeDetail
        home={home}
        operation={operation}
        onBarrio={(code) => {
          void navigate(`${map}?zonas=${code}`);
        }}
      />
    </>
  );
}
