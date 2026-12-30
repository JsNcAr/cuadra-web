import type { Section } from './Text';

export const method: Record<'es' | 'en', { title: string; sections: Section[] }> = {
  es: {
    title: 'Metodología y límites',
    sections: [
      {
        heading: 'Antes de decidir',
        paragraphs: [
          'Las cifras salen de precios pedidos en avisos, no de precios pagados. Los avisos pueden tener errores, estar desactualizados o no existir ya. Solo una parte de los datos se ha revisado a mano: no se ha medido qué tan acertadas son las marcas de precios inusuales ni la agrupación de avisos. Confirma siempre en el aviso y visitando la casa.',
        ],
      },
      {
        heading: 'El precio típico de una zona',
        paragraphs: [
          'Es la mediana: la mitad de las casas pide menos y la otra mitad más. Se usa porque unos pocos errores casi no la mueven.',
        ],
        list: [
          'Cuentan los avisos que el portal mostraba en la última consulta, con precio y área, y sin marcas de precio inusual.',
          'Cada casa cuenta una vez, aunque tenga varios avisos.',
          'En arriendo, el total mensual incluye la administración cuando el aviso la informa; cuando no, es solo el arriendo.',
          'El precio por m² es el precio, sin administración, dividido por el área.',
          'Con menos de 10 casas no se muestra precio. De 10 a 29 se marca con ≈, porque es aproximado.',
        ],
      },
      {
        heading: 'Lo usual en un barrio',
        paragraphs: [
          'En cada casa, su precio por m² se compara con la franja donde está la mitad central de las casas del mismo barrio y estrato. Fuera de esa franja no significa caro ni barato sin más: el estado, el piso o el edificio también pesan.',
        ],
      },
      {
        heading: 'Avisos de la misma casa',
        paragraphs: [
          'Dos avisos se agrupan cuando son de vivienda usada, están a menos de 60 m, coinciden en área, habitaciones, estrato, barrio y tipo de oferta, y sus precios y administración difieren en 2.500 pesos o menos. El piso y los parqueaderos deben coincidir cuando ambos se conocen. Las viviendas nuevas no se agrupan, porque los proyectos venden unidades idénticas. Se prefiere dejar dos avisos separados a juntar dos casas distintas.',
        ],
      },
      {
        heading: 'Datos inusuales y contradicciones',
        paragraphs: [
          'Un aviso marcado sigue visible, con su advertencia, pero no cuenta en las cifras. Se marca cuando:',
        ],
        list: [
          'El precio por m² está fuera de lo posible: en venta, menos de 1 millón o más de 30 millones; en arriendo, menos de 8.000 o más de 200.000.',
          'El precio por m² está muy lejos del de casas parecidas del mismo barrio y estrato (o de la localidad o la ciudad, si hay pocas).',
          'Hay menos de 10 m² por habitación.',
          'La administración cuesta más que el arriendo.',
        ],
      },
      {
        heading: 'Estrato y ubicación',
        paragraphs: [
          'El estrato es el del aviso; si no lo trae, el de la manzana. Cuando el aviso y la manzana difieren en dos niveles o más, o la descripción dice otra cosa, se advierte. Algunas ubicaciones son aproximadas y así se indica; las casas sin ubicación no aparecen en el mapa.',
        ],
      },
    ],
  },
  en: {
    title: 'Methodology and limits',
    sections: [
      {
        heading: 'Before you decide',
        paragraphs: [
          'The figures come from asking prices in adverts, not from prices paid. Adverts can be wrong, out of date or already gone. Only part of the data has been checked by hand: how often the unusual-price marks and the grouping of adverts are right has not been measured. Always confirm in the advert and by visiting the home.',
        ],
      },
      {
        heading: 'The typical price of an area',
        paragraphs: [
          'It is the median: half the homes ask less and half ask more. It is used because a few errors hardly move it.',
        ],
        list: [
          'Adverts count if the portal showed them at the last check, they state a price and an area, and they have no unusual-price mark.',
          'Each home counts once, even with several adverts.',
          'For rent, the monthly total includes the admin fee when the advert states it; otherwise it is the rent alone.',
          'Price per m² is the price, without the admin fee, divided by the area.',
          'Under 10 homes no price is shown. From 10 to 29 it is marked ≈, as approximate.',
        ],
      },
      {
        heading: 'What is usual in a barrio',
        paragraphs: [
          'For each home, its price per m² is compared with the range holding the middle half of homes in the same barrio and stratum. Outside that range does not simply mean dear or cheap: condition, floor and building matter too.',
        ],
      },
      {
        heading: 'Adverts of the same home',
        paragraphs: [
          'Two adverts are grouped when they are for used homes within 60 m, agree on area, bedrooms, stratum, barrio and kind of offer, and their prices and admin fee differ by 2,500 pesos or less. Floor and parking must agree where both are known. New homes are not grouped, because projects sell identical units. Leaving two adverts apart is preferred to joining two different homes.',
        ],
      },
      {
        heading: 'Unusual figures and contradictions',
        paragraphs: [
          'A marked advert stays visible, with its warning, but is left out of the figures. It is marked when:',
        ],
        list: [
          'The price per m² is beyond what is plausible: for sale, under 1 million or over 30 million; for rent, under 8,000 or over 200,000.',
          'The price per m² is far from that of similar homes in the same barrio and stratum (or localidad or city, where there are few).',
          'There is less than 10 m² per bedroom.',
          'The admin fee is higher than the rent.',
        ],
      },
      {
        heading: 'Stratum and location',
        paragraphs: [
          'The stratum is the advert’s; if it states none, the block’s. A warning is shown when advert and block differ by two levels or more, or the description says otherwise. Some locations are approximate and are marked so; homes without a location are not on the map.',
        ],
      },
    ],
  },
};
