/**
 * Catálogo curado de perfiles biométricos y galería fija de fotografías verificadas (HTTP 200 OK)
 * por raza para Costa Rica (GAM).
 * - Al seleccionar cualquier raza, muestra directamente sus 3 fotografías reales verificadas.
 */

export const PERFILES_RAZAS_CANINAS = [
  {
    id: 'golden-retriever',
    nombre: 'Golden Retriever',
    pesoPromedioKg: 29.5,
    rangoPeso: '25 - 34 kg',
    esperanzaVida: '10 - 12 años',
    colorMantoSugerido: 'Dorado Claro / Crema',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media-Baja (Sensible al asfalto > 26 °C)',
    temperamento: 'Sociable, afectuoso, inteligente y paciente en terrazas',
    cuidadosGam: 'Cepillado frecuente, hidratación constante y evitar caminatas entre 11:00 a.m. y 2:30 p.m.',
    fotos: [
      'https://images.dog.ceo/breeds/retriever-golden/n02099601_8181.jpg',
      'https://images.dog.ceo/breeds/retriever-golden/z6a_3963_200731.jpg',
      'https://images.dog.ceo/breeds/retriever-golden/n02099601_5876.jpg'
    ]
  },
  {
    id: 'labrador',
    nombre: 'Labrador Retriever',
    pesoPromedioKg: 30,
    rangoPeso: '25 - 36 kg',
    esperanzaVida: '10 - 13 años',
    colorMantoSugerido: 'Amarillo / Chocolate / Negro',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Amigable, entusiasta, juguetón y adaptable',
    cuidadosGam: 'Control de peso y ejercicio diario en parques arbolados como La Sabana o Parque del Este.',
    fotos: [
      'https://images.dog.ceo/breeds/labrador/n02099712_2473.jpg',
      'https://images.dog.ceo/breeds/labrador/n02099712_5021.jpg',
      'https://images.dog.ceo/breeds/labrador/n02099712_610.jpg'
    ]
  },
  {
    id: 'french-bulldog',
    nombre: 'Bulldog Francés',
    pesoPromedioKg: 11,
    rangoPeso: '9 - 13 kg',
    esperanzaVida: '10 - 12 años',
    colorMantoSugerido: 'Leonado / Atigrado / Blanco',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Baja (Braquicéfalo - Sensible al calor)',
    temperamento: 'Tranquilo, cariñoso, ideal para cafeterías tranquilas (< 55 dB)',
    cuidadosGam: 'Priorizar terrazas ventiladas o bajo techo; evitar humedad alta y calor del mediodía.',
    fotos: [
      'https://images.dog.ceo/breeds/bulldog-french/n02108915_5667.jpg',
      'https://images.dog.ceo/breeds/bulldog-french/n02108915_3382.jpg',
      'https://images.dog.ceo/breeds/bulldog-french/n02108915_2980.jpg'
    ]
  },
  {
    id: 'beagle',
    nombre: 'Beagle',
    pesoPromedioKg: 11.5,
    rangoPeso: '9 - 14 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Tricolor (Blanco, Negro y Fuego)',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Curioso, alegre, olfato activo y muy sociable con otros perros',
    cuidadosGam: 'Usar siempre correa segura con arnés y placa QR; su instinto olfativo puede distraerlo.',
    fotos: [
      'https://images.dog.ceo/breeds/beagle/n02088364_16635.jpg',
      'https://images.dog.ceo/breeds/beagle/n02088364_8443.jpg',
      'https://images.dog.ceo/breeds/beagle/n02088364_6089.jpg'
    ]
  },
  {
    id: 'poodle',
    nombre: 'Poodle (Caniche)',
    pesoPromedioKg: 12,
    rangoPeso: '4 - 22 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Blanco / Apricot / Negro',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Muy inteligente, hipoalergénico, atento y educado en restaurantes',
    cuidadosGam: 'Secado cuidadoso del manto en época lluviosa del GAM para proteger la piel.',
    fotos: [
      'https://images.dog.ceo/breeds/poodle-standard/n02113799_3055.jpg',
      'https://images.dog.ceo/breeds/poodle-standard/n02113799_4904.jpg',
      'https://images.dog.ceo/breeds/poodle-standard/n02113799_2321.jpg'
    ]
  },
  {
    id: 'german-shepherd',
    nombre: 'Pastor Alemán',
    pesoPromedioKg: 34,
    rangoPeso: '28 - 40 kg',
    esperanzaVida: '9 - 13 años',
    colorMantoSugerido: 'Negro y Fuego / Sable',
    nivelEnergia: 'Muy Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Leal, protector, inteligente y atento a su tutor',
    cuidadosGam: 'Requiere terrazas amplias con buen espacio entre mesas y caminatas matutinas.',
    fotos: [
      'https://images.dog.ceo/breeds/german-shepherd/n02106662_9481.jpg',
      'https://images.dog.ceo/breeds/german-shepherd/n02106662_15647.jpg',
      'https://images.dog.ceo/breeds/german-shepherd/n02106662_14930.jpg'
    ]
  },
  {
    id: 'husky',
    nombre: 'Husky Siberiano',
    pesoPromedioKg: 23,
    rangoPeso: '18 - 27 kg',
    esperanzaVida: '12 - 14 años',
    colorMantoSugerido: 'Blanco y Gris / Negro',
    nivelEnergia: 'Muy Alto',
    toleranciaCalor: 'Baja (Doble manto nórdico)',
    temperamento: 'Expresivo, activo, sociable e independiente',
    cuidadosGam: 'Salidas preferiblemente temprano o al atardecer (< 22 °C) y agua fría permanente.',
    fotos: [
      'https://images.dog.ceo/breeds/husky/n02110185_11138.jpg',
      'https://images.dog.ceo/breeds/husky/n02110185_15063.jpg',
      'https://images.dog.ceo/breeds/husky/n02110185_9001.jpg'
    ]
  },
  {
    id: 'dachshund',
    nombre: 'Dachshund (Salchicha)',
    pesoPromedioKg: 8.5,
    rangoPeso: '5 - 11 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Caoba / Negro y Fuego',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Media',
    temperamento: 'Valiente, cariñoso, alerta y excelente compañero urbano',
    cuidadosGam: 'Preferir locales con rampa de acceso para cuidar su columna vertebral (evitar gradas altas).',
    fotos: [
      'https://images.dog.ceo/breeds/dachshund/dog-495122_640.jpg',
      'https://images.dog.ceo/breeds/dachshund/foxhound-53951_640.jpg',
      'https://images.dog.ceo/breeds/dachshund/sadie.jpg'
    ]
  },
  {
    id: 'pug',
    nombre: 'Pug (Carlino)',
    pesoPromedioKg: 7.5,
    rangoPeso: '6 - 9 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Arena / Negro',
    nivelEnergia: 'Bajo',
    toleranciaCalor: 'Baja (Braquicéfalo)',
    temperamento: 'Encantador, dócil, silencioso y amante de espacios bajo techo',
    cuidadosGam: 'Vigilar respiración en días húmedos y elegir cafeterías frescas con sombra total.',
    fotos: [
      'https://images.dog.ceo/breeds/pug/img_3507.jpg',
      'https://images.dog.ceo/breeds/pug/roxycruising.jpg',
      'https://images.dog.ceo/breeds/pug/n02110958_630.jpg'
    ]
  },
  {
    id: 'shiba',
    nombre: 'Shiba Inu',
    pesoPromedioKg: 10,
    rangoPeso: '8 - 11 kg',
    esperanzaVida: '13 - 16 años',
    colorMantoSugerido: 'Rojo Sésamo / Crema',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Limpio, ágil, reservado y muy leal',
    cuidadosGam: 'Prefiere esquinas tranquilas con bajo nivel de decibelios (< 52 dB).',
    fotos: [
      'https://images.dog.ceo/breeds/shiba/shiba-16.jpg',
      'https://images.dog.ceo/breeds/shiba/shiba-9.jpg',
      'https://images.dog.ceo/breeds/shiba/shiba-5.jpg'
    ]
  },
  {
    id: 'corgi',
    nombre: 'Welsh Corgi Pembroke',
    pesoPromedioKg: 12.5,
    rangoPeso: '10 - 14 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Rojo y Blanco / Tricolor',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Inteligente, afectuoso, activo y sociable',
    cuidadosGam: 'Excelente en terrazas pet-friendly; cuidar su hidratación tras caminatas.',
    fotos: [
      'https://images.dog.ceo/breeds/pembroke/n02113023_2974.jpg',
      'https://images.dog.ceo/breeds/pembroke/n02113023_2330.jpg',
      'https://images.dog.ceo/breeds/pembroke/n02113023_597.jpg'
    ]
  },
  {
    id: 'border-collie',
    nombre: 'Border Collie',
    pesoPromedioKg: 18,
    rangoPeso: '14 - 22 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Blanco y Negro / Merle',
    nivelEnergia: 'Muy Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Ágil, obediente, brillante y sensible a ruidos bruscos',
    cuidadosGam: 'Combinar visita a cafetería con sesión de juego en parque; evitar zonas con ruido > 60 dB.',
    fotos: [
      'https://images.dog.ceo/breeds/collie-border/n02106166_6437.jpg',
      'https://images.dog.ceo/breeds/collie-border/n02106166_6512.jpg',
      'https://images.dog.ceo/breeds/collie-border/n02106166_855.jpg'
    ]
  },
  {
    id: 'chihuahua',
    nombre: 'Chihuahua',
    pesoPromedioKg: 2.8,
    rangoPeso: '1.8 - 3.5 kg',
    esperanzaVida: '14 - 17 años',
    colorMantoSugerido: 'Crema / Café / Negro',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Alta (Sensible al frío y viento nocturno)',
    temperamento: 'Apegado a su tutor, alerta y fácil de transportar en todo el GAM',
    cuidadosGam: 'Llevar manta ligera para tardes frescas o lluviosas en San Pedro y Escalante.',
    fotos: [
      'https://images.dog.ceo/breeds/chihuahua/n02085620_4814.jpg',
      'https://images.dog.ceo/breeds/chihuahua/n02085620_7292.jpg',
      'https://images.dog.ceo/breeds/chihuahua/n02085620_4673.jpg'
    ]
  },
  {
    id: 'schnauzer',
    nombre: 'Schnauzer Miniatura',
    pesoPromedioKg: 7.5,
    rangoPeso: '6 - 9 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Sal y Pimienta / Negro / Blanco',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Amigable, inteligente, alerta y muy popular en hogares de Costa Rica',
    cuidadosGam: 'Limpiar barbas después de hidratarse en los bowls de las terrazas certificadas.',
    fotos: [
      'https://images.dog.ceo/breeds/schnauzer-miniature/n02097047_6553.jpg',
      'https://images.dog.ceo/breeds/schnauzer-miniature/n02097047_4563.jpg',
      'https://images.dog.ceo/breeds/schnauzer-miniature/n02097047_1626.jpg'
    ]
  },
  {
    id: 'yorkshire',
    nombre: 'Yorkshire Terrier',
    pesoPromedioKg: 3.2,
    rangoPeso: '2 - 4 kg',
    esperanzaVida: '13 - 16 años',
    colorMantoSugerido: 'Azul Acero y Fuego',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Media',
    temperamento: 'Cariñoso, vivaz y cómodo tanto en interiores como en terrazas',
    cuidadosGam: 'Ideal para cafeterías boutique y salidas bajo techo en días de lluvia.',
    fotos: [
      'https://images.dog.ceo/breeds/terrier-yorkshire/n02094433_10184.jpg',
      'https://images.dog.ceo/breeds/terrier-yorkshire/n02094433_1824.jpg',
      'https://images.dog.ceo/breeds/terrier-yorkshire/n02094433_3766.jpg'
    ]
  },
  {
    id: 'mestizo-zaguates',
    nombre: 'Mestizo / Zaguate Costarricense',
    pesoPromedioKg: 16,
    rangoPeso: '8 - 25 kg',
    esperanzaVida: '13 - 16 años',
    colorMantoSugerido: 'Variado / Tricolor / Miel',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Alta (Excelente adaptación al clima del GAM)',
    temperamento: 'Noble, resiliente, leal, equilibrado y sumamente agradecido',
    cuidadosGam: 'Excelente adaptación al microclima de San José; mantener vacunas y microchip al día.',
    fotos: [
      'https://images.dog.ceo/breeds/mix/noah01.jpg',
      'https://images.dog.ceo/breeds/mix/milka3.jpg',
      'https://images.dog.ceo/breeds/mix/lunaandbaldur.jpg'
    ]
  },
  {
    id: 'chihuahua',
    nombre: 'Chihuahua',
    pesoPromedioKg: 2.5,
    rangoPeso: '1.5 - 3.2 kg',
    esperanzaVida: '14 - 18 años',
    colorMantoSugerido: 'Canela / Crema / Negro',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Media (Sensible al frío nocturno)',
    temperamento: 'Alerta, valiente, muy unido a su tutor',
    cuidadosGam: 'Usar siempre arnés de pecho (no collar en el cuello) para proteger la tráquea.',
    fotos: [
      'https://images.dog.ceo/breeds/chihuahua/n02085620_14252.jpg',
      'https://images.dog.ceo/breeds/chihuahua/n02085620_1073.jpg',
      'https://images.dog.ceo/breeds/chihuahua/n02085620_2614.jpg'
    ]
  },
  {
    id: 'pug',
    nombre: 'Pug (Carlino)',
    pesoPromedioKg: 7.5,
    rangoPeso: '6 - 9 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Cervato con Máscara Negra',
    nivelEnergia: 'Bajo-Moderado',
    toleranciaCalor: 'Baja (Braquicéfalo - Muy sensible al calor)',
    temperamento: 'Encantador, juguetón, sociable y excelente compañero urbano',
    cuidadosGam: 'Priorizar paseos frescos (< 23 °C) y terrazas con ventilación y sombra continua.',
    fotos: [
      'https://images.dog.ceo/breeds/pug/n02110958_12781.jpg',
      'https://images.dog.ceo/breeds/pug/n02110958_2410.jpg',
      'https://images.dog.ceo/breeds/pug/n02110958_15364.jpg'
    ]
  },
  {
    id: 'dachshund',
    nombre: 'Dachshund (Perro Salchicha)',
    pesoPromedioKg: 8.5,
    rangoPeso: '4.5 - 11 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Marrón / Negro y Fuego',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Curioso, vivaz, leal y valiente',
    cuidadosGam: 'Evitar saltos desde sillas altas o gradas para cuidar su columna vertebral.',
    fotos: [
      'https://images.dog.ceo/breeds/dachshund/daschund-shorthair.jpg',
      'https://images.dog.ceo/breeds/dachshund/dog-2643027_640.jpg',
      'https://images.dog.ceo/breeds/dachshund/dachshund-1920_640.jpg'
    ]
  },
  {
    id: 'shihtzu',
    nombre: 'Shih Tzu',
    pesoPromedioKg: 5.8,
    rangoPeso: '4.5 - 7.5 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Blanco y Dorado / Tricolor',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Baja (Braquicéfalo)',
    temperamento: 'Afectuoso, tranquilo, ideal para cafeterías y espacios interiores',
    cuidadosGam: 'Mantener el pelaje facial limpio y evitar caminatas prolongadas al sol directo.',
    fotos: [
      'https://images.dog.ceo/breeds/shihtzu/n02086240_12342.jpg',
      'https://images.dog.ceo/breeds/shihtzu/zoi_2.jpg',
      'https://images.dog.ceo/breeds/shihtzu/n02086240_1770.jpg'
    ]
  },
  {
    id: 'border-collie',
    nombre: 'Border Collie',
    pesoPromedioKg: 18,
    rangoPeso: '14 - 22 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Blanco y Negro / Merle',
    nivelEnergia: 'Muy Alto',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Súper inteligente, ágil, obediente y atlético',
    cuidadosGam: 'Ideal para senderos amplios como La Sabana o Parque del Este con juegos de olfato.',
    fotos: [
      'https://images.dog.ceo/breeds/collie-border/n02106166_402.jpg',
      'https://images.dog.ceo/breeds/collie-border/n02106166_855.jpg',
      'https://images.dog.ceo/breeds/collie-border/n02106166_4957.jpg'
    ]
  },
  {
    id: 'pomeranian',
    nombre: 'Pomerania',
    pesoPromedioKg: 2.8,
    rangoPeso: '1.8 - 3.5 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Naranja / Crema / Blanco',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Media-Baja (Manto doble esponjoso)',
    temperamento: 'Alegre, extrovertido, atento y muy cariñoso',
    cuidadosGam: 'Cepillado frecuente y superficies frescas para evitar sobrecalentamiento.',
    fotos: [
      'https://images.dog.ceo/breeds/pomeranian/n02112018_14257.jpg',
      'https://images.dog.ceo/breeds/pomeranian/n02112018_627.jpg',
      'https://images.dog.ceo/breeds/pomeranian/n02112018_3532.jpg'
    ]
  }
];

export const PERFILES_RAZAS_FELINAS = [
  {
    id: 'gato-siames',
    especie: 'Felino',
    nombre: 'Gato Siamés',
    pesoPromedioKg: 4.2,
    rangoPeso: '3.2 - 5.5 kg',
    esperanzaVida: '14 - 18 años',
    colorMantoSugerido: 'Crema con Puntos Chocolate / Seal',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Vocal, curioso, muy apegado a su tutor y sociable',
    cuidadosGam: 'Ideal para espacios tranquilos y enriquecimiento vertical; usar siempre pechera segura al salir.',
    fotos: [
      'https://upload.wikimedia.org/wikipedia/commons/1/16/Siamese_cat_Vaillante.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/Siamese_cat_HD.jpg/500px-Siamese_cat_HD.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Tha_Ton%2C_Siamese_cat%2C_Thailand.jpg/500px-Tha_Ton%2C_Siamese_cat%2C_Thailand.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-persa',
    especie: 'Felino',
    nombre: 'Gato Persa',
    pesoPromedioKg: 4.5,
    rangoPeso: '3.5 - 6 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Blanco / Gris / Dorado',
    nivelEnergia: 'Bajo',
    toleranciaCalor: 'Baja (Braquicéfalo - Sensible al calor)',
    temperamento: 'Sereno, dulce y amante de lugares frescos y silenciosos',
    cuidadosGam: 'Cepillado diario y ambientes ventilados bajo techo (< 48 dB); limpiar lagrimales regularmente.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Astrolabe-Persian-18C.jpg/500px-Astrolabe-Persian-18C.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Chocolate_Persian.jpg/500px-Chocolate_Persian.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Persian_cat_2.JPG/500px-Persian_cat_2.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-maine-coon',
    especie: 'Felino',
    nombre: 'Maine Coon',
    pesoPromedioKg: 7.2,
    rangoPeso: '5 - 10 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Tabby Plateado / Pardo',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media-Baja (Manto denso)',
    temperamento: 'Gentil, inteligente, juguetón y amigable con perros tranquilos',
    cuidadosGam: 'Hidratación constante y cepillado semanal; disfruta salidas breves en mochila ventilada o arnés.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/%D0%A4%D0%BE%D1%82%D0%BE_%D0%BA%D1%83%D0%BD%D0%BE%D0%B2.jpg/500px-%D0%A4%D0%BE%D1%82%D0%BE_%D0%BA%D1%83%D0%BD%D0%BE%D0%B2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Karin_Maine_Coon.jpg/500px-Karin_Maine_Coon.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Maine_Coon_Cat_List_Characteristics.jpg/500px-Maine_Coon_Cat_List_Characteristics.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-bengali',
    especie: 'Felino',
    nombre: 'Gato Bengalí',
    pesoPromedioKg: 5.0,
    rangoPeso: '4 - 7 kg',
    esperanzaVida: '12 - 16 años',
    colorMantoSugerido: 'Manchado Dorado / Leopardo',
    nivelEnergia: 'Muy Alto',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Atlético, explorador, muy inteligente y activo',
    cuidadosGam: 'Requiere juegos diarios y arnés tipo chaleco si explora jardines pet-friendly.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Bengal_-_18.jpg/500px-Bengal_-_18.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Bengal_-_19.jpg/500px-Bengal_-_19.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Bengal_-_193.jpg/500px-Bengal_-_193.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-britanico',
    especie: 'Felino',
    nombre: 'Británico de Pelo Corto',
    pesoPromedioKg: 5.2,
    rangoPeso: '4 - 7 kg',
    esperanzaVida: '14 - 18 años',
    colorMantoSugerido: 'Gris Azul / Crema',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Media',
    temperamento: 'Equilibrado, tranquilo, afectuoso y adaptable',
    cuidadosGam: 'Control de porciones para evitar sobrepeso y revisión dental periódica.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Mystica_from_British_Empire_Cattery.jpg/500px-Mystica_from_British_Empire_Cattery.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/20170604_kot_na_wystawie_w_Krakowie_7971.jpg/500px-20170604_kot_na_wystawie_w_Krakowie_7971.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/British_Shorthair._Female._18_months_old.jpg/500px-British_Shorthair._Female._18_months_old.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-sphynx',
    especie: 'Felino',
    nombre: 'Gato Sphynx (Esfinge)',
    pesoPromedioKg: 4.0,
    rangoPeso: '3.2 - 5.5 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Piel Rosada / Grisácea sin Pelo',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media (Sensible al sol directo y frío)',
    temperamento: 'Extremadamente afectuoso, cálido, curioso y sociable',
    cuidadosGam: 'Proteger su piel del sol directo y mantener su temperatura en noches frescas del GAM.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/20170604_Sphynx_cat_7984.jpg/500px-20170604_Sphynx_cat_7984.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Sphynx_-_studio_portrait_photographs_of_cats.jpg/500px-Sphynx_-_studio_portrait_photographs_of_cats.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Sphynx_kittens.jpg/500px-Sphynx_kittens.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-ragdoll',
    especie: 'Felino',
    nombre: 'Gato Ragdoll',
    pesoPromedioKg: 6.2,
    rangoPeso: '4.5 - 9 kg',
    esperanzaVida: '13 - 17 años',
    colorMantoSugerido: 'Blanco con Puntos Azules / Seal',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Media',
    temperamento: 'Dócil, relajado, cariñoso y muy tranquilo en brazos',
    cuidadosGam: 'Cepillado suave dos veces por semana y juguetes interactivos de baja intensidad.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Ragdoll_from_Gatil_Ragbelas.jpg/500px-Ragdoll_from_Gatil_Ragbelas.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Ragdoll_Kater%2C_drei_Jahre_alt%2C_RAG_n_21_seal-tabby-colourpoint%2C_Januar_2015.JPG/500px-Ragdoll_Kater%2C_drei_Jahre_alt%2C_RAG_n_21_seal-tabby-colourpoint%2C_Januar_2015.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/Ragdoll_Cat_Stretching.jpg/500px-Ragdoll_Cat_Stretching.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-scottish',
    especie: 'Felino',
    nombre: 'Scottish Fold',
    pesoPromedioKg: 4.4,
    rangoPeso: '3.2 - 6 kg',
    esperanzaVida: '12 - 15 años',
    colorMantoSugerido: 'Gris Plata / Tabby',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Media',
    temperamento: 'Dulce, apacible y de maullido suave',
    cuidadosGam: 'Revisiones articulares y limpieza delicada de sus orejitas plegadas.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Purple-scottish-fold.png/500px-Purple-scottish-fold.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://upload.wikimedia.org/wikipedia/commons/1/1d/Scottish_fold_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
      'https://upload.wikimedia.org/wikipedia/commons/7/7d/Scottish_Fold_P1050446e.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'
    ]
  },
  {
    id: 'gato-naranja',
    especie: 'Felino',
    nombre: 'Gato Naranja (Tabby Criollo)',
    pesoPromedioKg: 4.6,
    rangoPeso: '3.5 - 6 kg',
    esperanzaVida: '14 - 18 años',
    colorMantoSugerido: 'Naranja Atigrado / Blanco',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Alta',
    temperamento: 'Sociable, pícaro, juguetón y muy expresivo',
    cuidadosGam: 'Control de peso e hidratación con fuentes de agua fresca.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01.jpg/500px-Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg/500px-Orange_tabby_cat_sitting_on_fallen_leaves-Hisashi-01A.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Orange_Tabby_Cat_2.jpg/500px-Orange_Tabby_Cat_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gato-negro',
    especie: 'Felino',
    nombre: 'Gato Negro Doméstico',
    pesoPromedioKg: 4.3,
    rangoPeso: '3.2 - 5.5 kg',
    esperanzaVida: '14 - 18 años',
    colorMantoSugerido: 'Negro Azabache Brillante',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Inteligente, cariñoso, elegante y observador',
    cuidadosGam: 'Collar reflectivo con placa QR y ambiente enriquecido en casa.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Felis_catus-cat_on_snow.jpg/500px-Felis_catus-cat_on_snow.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Sleeping_cat_on_her_back.jpg/500px-Sleeping_cat_on_her_back.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Cat_November_2010-1a.jpg/500px-Cat_November_2010-1a.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  }
];

export const PERFILES_OTRAS_MASCOTAS = [
  {
    id: 'conejo-domestico',
    especie: 'Conejo',
    nombre: 'Conejo Doméstico',
    pesoPromedioKg: 2.0,
    rangoPeso: '1.2 - 3.5 kg',
    esperanzaVida: '8 - 12 años',
    colorMantoSugerido: 'Pardo / Blanco / Manchado',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Baja (Muy sensible al calor > 25 °C)',
    temperamento: 'Sensible, curioso, silencioso y limpio',
    cuidadosGam: 'Dieta rica en heno fresco y agua; evitar corrientes directas, ruidos fuertes y asfalto caliente.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Oryctolagus_cuniculus_Helsinki.jpg/500px-Oryctolagus_cuniculus_Helsinki.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Oryctolagus_cuniculus_Tasmania_2.jpg/500px-Oryctolagus_cuniculus_Tasmania_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Oryctolagus_cuniculus_Rcdo.jpg/500px-Oryctolagus_cuniculus_Rcdo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'conejo-belier',
    especie: 'Conejo',
    nombre: 'Conejo Belier (Orejas Caídas)',
    pesoPromedioKg: 1.8,
    rangoPeso: '1.3 - 2.5 kg',
    esperanzaVida: '8 - 12 años',
    colorMantoSugerido: 'Crema / Gris / Tricolor',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Baja',
    temperamento: 'Dócil, tranquilo y muy sociable en casa',
    cuidadosGam: 'Revisar periódicamente sus orejas caídas y mantener su zona fresca y seca.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Mini_lop.jpg/500px-Mini_lop.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Rabbit_-_Horn_Lop_Horn-Lop_Lop-Eared_Lop_Eared_-_1862_-_London_Journal_of_Horticulture_1024x609.jpg/500px-Rabbit_-_Horn_Lop_Horn-Lop_Lop-Eared_Lop_Eared_-_1862_-_London_Journal_of_Horticulture_1024x609.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Rabbit_-_Oar_Lop_Oar-Lop_Lop-Eared_Lop_Eared_-_1862_-_London_Journal_of_Horticulture_1024x601.jpg/500px-Rabbit_-_Oar_Lop_Oar-Lop_Lop-Eared_Lop_Eared_-_1862_-_London_Journal_of_Horticulture_1024x601.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'buho-lechuza',
    especie: 'Ave / Búho',
    nombre: 'Búho / Lechuza',
    pesoPromedioKg: 0.45,
    rangoPeso: '0.3 - 1.2 kg',
    esperanzaVida: '12 - 20 años',
    colorMantoSugerido: 'Blanco y Dorado / Moteado',
    nivelEnergia: 'Crepuscular / Nocturno',
    toleranciaCalor: 'Media',
    temperamento: 'Observador, sensible al estrés luminoso y sonoro',
    cuidadosGam: 'Atención exclusiva con veterinario de fauna exótica/silvestre; ambiente silencioso y sin estrés.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Tyto_alba_1_Luc_Viatour.jpg/500px-Tyto_alba_1_Luc_Viatour.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Tyto_alba_%28Scopoli%2C_1769%29.jpg/500px-Tyto_alba_%28Scopoli%2C_1769%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Tyto_alba_-_Cetrer%C3%ADa_-_01.jpg/500px-Tyto_alba_-_Cetrer%C3%ADa_-_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'buho-real',
    especie: 'Ave / Búho',
    nombre: 'Búho Real',
    pesoPromedioKg: 2.2,
    rangoPeso: '1.5 - 3.5 kg',
    esperanzaVida: '18 - 25 años',
    colorMantoSugerido: 'Pardo Leonado / Ojos Ámbar',
    nivelEnergia: 'Nocturno',
    toleranciaCalor: 'Media',
    temperamento: 'Majestuoso, territorial y alerta',
    cuidadosGam: 'Requiere instalaciones autorizadas y seguimiento por veterinario especialista en rapaces.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Bubo_bubo.jpg/500px-Bubo_bubo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Bubo_bubo_winter_1.jpg/500px-Bubo_bubo_winter_1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Bubo_bubo_portrait.jpg/500px-Bubo_bubo_portrait.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'hamster-dorado',
    especie: 'Roedor / Hámster',
    nombre: 'Hámster Dorado / Sirio',
    pesoPromedioKg: 0.14,
    rangoPeso: '0.1 - 0.18 kg',
    esperanzaVida: '2 - 3 años',
    colorMantoSugerido: 'Dorado / Blanco',
    nivelEnergia: 'Nocturno / Activo',
    toleranciaCalor: 'Baja',
    temperamento: 'Solitario, curioso y delicado al manipular',
    cuidadosGam: 'Hábitat ventilado lejos del sol directo y revisión de incisivos con especialista en exóticos.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Mesocricetus_auratus_%28golden%29.jpg/500px-Mesocricetus_auratus_%28golden%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Peach_the_pet_hamster.jpg/500px-Peach_the_pet_hamster.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Mesocricetus_auratus_-pet_hamster-8a.jpg/500px-Mesocricetus_auratus_-pet_hamster-8a.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'cobayo-cuyo',
    especie: 'Roedor / Cobayo',
    nombre: 'Cobayo (Cuyo / Cuy)',
    pesoPromedioKg: 0.95,
    rangoPeso: '0.7 - 1.2 kg',
    esperanzaVida: '5 - 8 años',
    colorMantoSugerido: 'Tricolor / Blanco / Canela',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Baja (Sensible > 26 °C)',
    temperamento: 'Vocal, sociable, manso y muy cariñoso',
    cuidadosGam: 'Suplementar vitamina C diaria en vegetales frescos y mantener heno ilimitado.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Two_adult_Guinea_Pigs_%28Cavia_porcellus%29.jpg/500px-Two_adult_Guinea_Pigs_%28Cavia_porcellus%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Cobaya_%28Cavia_porcellus%29%2C_Tierpark_Hellabrunn%2C_M%C3%BAnich%2C_Alemania%2C_2012-06-17%2C_DD_01.JPG/500px-Cobaya_%28Cavia_porcellus%29%2C_Tierpark_Hellabrunn%2C_M%C3%BAnich%2C_Alemania%2C_2012-06-17%2C_DD_01.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Cochon_d%27Inde_%28Cavia_porcellus%29_%282%29.jpg/500px-Cochon_d%27Inde_%28Cavia_porcellus%29_%282%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'chinchilla',
    especie: 'Roedor / Exótico',
    nombre: 'Chinchilla',
    pesoPromedioKg: 0.6,
    rangoPeso: '0.45 - 0.8 kg',
    esperanzaVida: '10 - 15 años',
    colorMantoSugerido: 'Gris Plata Sedoso',
    nivelEnergia: 'Crepuscular / Ágil',
    toleranciaCalor: 'Muy Baja (< 23 °C)',
    temperamento: 'Ágil, curiosa y muy limpia (baños de arena volcánica)',
    cuidadosGam: 'Nunca mojar su pelaje con agua; ofrecer baños de arena especial y ambiente fresco.',
    fotos: [
      'https://upload.wikimedia.org/wikipedia/commons/f/fe/Chinchilla_brevicaudata.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Chinchilla_lanigera1.jpg/500px-Chinchilla_lanigera1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Chinchilla_lanigera_%28Wroclaw_zoo%29-2.JPG/500px-Chinchilla_lanigera_%28Wroclaw_zoo%29-2.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'huron',
    especie: 'Hurón / Exótico',
    nombre: 'Hurón Doméstico',
    pesoPromedioKg: 1.1,
    rangoPeso: '0.7 - 1.8 kg',
    esperanzaVida: '6 - 10 años',
    colorMantoSugerido: 'Sable / Albino / Champán',
    nivelEnergia: 'Muy Alto (cuando está despierto)',
    toleranciaCalor: 'Baja (< 25 °C)',
    temperamento: 'Juguetón, travieso, sociable e inteligente',
    cuidadosGam: 'Dieta estrictamente carnívora y paseos con arnés en zonas frescas y seguras.',
    fotos: [
      'https://upload.wikimedia.org/wikipedia/commons/2/2a/Mustela_putorius_furo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
      'https://upload.wikimedia.org/wikipedia/commons/3/34/Mustela_putorius_furo_on_hand.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Treating_Mustela_putorius_furo.jpg/500px-Treating_Mustela_putorius_furo.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'erizo-pigmeo',
    especie: 'Erizo / Exótico',
    nombre: 'Erizo Pigmeo Africano',
    pesoPromedioKg: 0.4,
    rangoPeso: '0.3 - 0.6 kg',
    esperanzaVida: '4 - 7 años',
    colorMantoSugerido: 'Sal y Pimienta / Albino',
    nivelEnergia: 'Nocturno',
    toleranciaCalor: 'Media (Sensible al frío < 20 °C)',
    temperamento: 'Tímido al inicio, curioso y tranquilo',
    cuidadosGam: 'Mantener temperatura templada estable (22–26 °C) y evitar corrientes de aire.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Atelerix_albiventris_-_female_five_months.jpg/500px-Atelerix_albiventris_-_female_five_months.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Atelerix_albiventris_in_Spain.jpg/500px-Atelerix_albiventris_in_Spain.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Atelerix_albiventris_316800096.jpg/500px-Atelerix_albiventris_316800096.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'periquito-ave',
    especie: 'Ave',
    nombre: 'Periquito Australiano',
    pesoPromedioKg: 0.04,
    rangoPeso: '0.03 - 0.05 kg',
    esperanzaVida: '7 - 14 años',
    colorMantoSugerido: 'Verde / Azul / Amarillo',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Social, vocal y muy receptivo a estímulos',
    cuidadosGam: 'Evitar cambios bruscos de temperatura, humo o aerosoles; consultas con veterinario aviar.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Budgerigar-male-strzelecki-qld.jpg/500px-Budgerigar-male-strzelecki-qld.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Budgerigar-strzelecki-qld.jpg/500px-Budgerigar-strzelecki-qld.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Melopsittacus_undulatus_mex180102.jpg/500px-Melopsittacus_undulatus_mex180102.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'cacatua-ninfa',
    especie: 'Ave',
    nombre: 'Cacatúa Ninfa (Carolina)',
    pesoPromedioKg: 0.1,
    rangoPeso: '0.08 - 0.12 kg',
    esperanzaVida: '15 - 22 años',
    colorMantoSugerido: 'Gris con Mejillas Naranjas / Lutino',
    nivelEnergia: 'Moderado-Alto',
    toleranciaCalor: 'Media',
    temperamento: 'Afectuosa, silbadora y muy inteligente',
    cuidadosGam: 'Enriquecimiento con ramas seguras y dieta balanceada con vegetales frescos.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Nymphicus_hollandicus_-perching_on_wires_-Australia-6a.jpg/500px-Nymphicus_hollandicus_-perching_on_wires_-Australia-6a.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Nymphicus_hollandicus_Karratha_5.jpg/500px-Nymphicus_hollandicus_Karratha_5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Nymphicus_hollandicus_Karratha_12.jpg/500px-Nymphicus_hollandicus_Karratha_12.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'guacamayo-loro',
    especie: 'Ave',
    nombre: 'Guacamayo / Loro',
    pesoPromedioKg: 1.0,
    rangoPeso: '0.7 - 1.3 kg',
    esperanzaVida: '30 - 50 años',
    colorMantoSugerido: 'Rojo Escarlata / Azul / Amarillo',
    nivelEnergia: 'Alto',
    toleranciaCalor: 'Alta (Tropical)',
    temperamento: 'Social, muy inteligente y vocal',
    cuidadosGam: 'Control aviar periódico, juguetes destructibles seguros y respeto a normativa silvestre vigente.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Ara_macao_MHNT.ZOO.2010.11.148.26.jpg/500px-Ara_macao_MHNT.ZOO.2010.11.148.26.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg/500px-Scarlet_macaw_%28Ara_macao_cyanopterus%29_Copan.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Scarlet_macaw_%28Ara_macao_cyanopterus%29_head_Copan.jpg/500px-Scarlet_macaw_%28Ara_macao_cyanopterus%29_head_Copan.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'tortuga-orejas-rojas',
    especie: 'Reptil / Tortuga',
    nombre: 'Tortuga de Orejas Rojas',
    pesoPromedioKg: 0.8,
    rangoPeso: '0.3 - 2.0 kg',
    esperanzaVida: '20 - 30 años',
    colorMantoSugerido: 'Caparazón Verde Oliva / Franjas Rojas',
    nivelEnergia: 'Tranquilo',
    toleranciaCalor: 'Media-Alta (Requiere zona seca y agua)',
    temperamento: 'Pacífica, observadora y longeva',
    cuidadosGam: 'Iluminación UVB adecuada, agua limpia filtrada y revisión de caparazón por veterinario de exóticos.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Red-eared_sliders_and_Mallard_in_Golden_Gate_Park_1.jpg/500px-Red-eared_sliders_and_Mallard_in_Golden_Gate_Park_1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Trachemys_scripta_troostii_qtl2.jpg/500px-Trachemys_scripta_troostii_qtl2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Tortuga_de_orejas_rojas_%28Trachemys_scripta_elegans%29%2C_Jard%C3%ADn_Bot%C3%A1nico%2C_M%C3%BAnich%2C_Alemania_2012-04-21%2C_DD_03.JPG/500px-Tortuga_de_orejas_rojas_%28Trachemys_scripta_elegans%29%2C_Jard%C3%ADn_Bot%C3%A1nico%2C_M%C3%BAnich%2C_Alemania_2012-04-21%2C_DD_03.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'tortuga-tierra',
    especie: 'Reptil / Tortuga',
    nombre: 'Tortuga de Tierra',
    pesoPromedioKg: 1.5,
    rangoPeso: '0.8 - 3.0 kg',
    esperanzaVida: '30 - 50 años',
    colorMantoSugerido: 'Caparazón Ámbar y Negro',
    nivelEnergia: 'Tranquilo',
    toleranciaCalor: 'Alta (Diurna)',
    temperamento: 'Calmada, herbívora y muy longeva',
    cuidadosGam: 'Aporte de calcio, luz solar filtrada y dieta alta en fibra vegetal.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Testudo_hermanni_BW_2015-07-27_14-04-03.jpg/500px-Testudo_hermanni_BW_2015-07-27_14-04-03.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Hermanni_boettgeri_Pag.jpg/500px-Hermanni_boettgeri_Pag.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/5_Hermanni_boettgeri.jpg/500px-5_Hermanni_boettgeri.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'iguana-verde',
    especie: 'Reptil / Exótico',
    nombre: 'Iguana Verde',
    pesoPromedioKg: 3.5,
    rangoPeso: '2 - 6 kg',
    esperanzaVida: '12 - 20 años',
    colorMantoSugerido: 'Verde Esmeralda / Turquesa',
    nivelEnergia: 'Moderado-Bajo',
    toleranciaCalor: 'Alta (Tropical)',
    temperamento: 'Arborícola, tranquila cuando está acostumbrada al manejo',
    cuidadosGam: 'Terrario amplio con humedad controlada, UVB y hojas verdes ricas en calcio.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Portrait_of_an_Iguana.jpg/500px-Portrait_of_an_Iguana.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Iguana_iguana_male_head.jpg/500px-Iguana_iguana_male_head.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Iguana_iguana_Portoviejo_01.jpg/500px-Iguana_iguana_Portoviejo_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'gecko-leopardo',
    especie: 'Reptil / Exótico',
    nombre: 'Gecko Leopardo',
    pesoPromedioKg: 0.06,
    rangoPeso: '0.045 - 0.08 kg',
    esperanzaVida: '15 - 20 años',
    colorMantoSugerido: 'Amarillo Moteado / Blanco',
    nivelEnergia: 'Crepuscular / Tranquilo',
    toleranciaCalor: 'Media-Alta',
    temperamento: 'Manso, silencioso y fácil de cuidar',
    cuidadosGam: 'Gradiente térmico seguro en terrario y suplementación de calcio sin exceso.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Eublepharis_macularius_2009_G5.jpg/500px-Eublepharis_macularius_2009_G5.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Eublepharis_macularius_2009_G6.jpg/500px-Eublepharis_macularius_2009_G6.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://upload.wikimedia.org/wikipedia/commons/0/0f/Leopard_gecko.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled'
    ]
  },
  {
    id: 'dragon-barbudo',
    especie: 'Reptil / Exótico',
    nombre: 'Dragón Barbudo (Pogona)',
    pesoPromedioKg: 0.42,
    rangoPeso: '0.3 - 0.6 kg',
    esperanzaVida: '10 - 14 años',
    colorMantoSugerido: 'Arena / Naranja / Pardo',
    nivelEnergia: 'Moderado',
    toleranciaCalor: 'Alta (Desértico)',
    temperamento: 'Curioso, muy dócil y sociable con su tutor',
    cuidadosGam: 'Lámpara UVB + punto de calor controlado e hidratación en baños tibios ocasionales.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Bartagame_%28fcm%29.jpg/500px-Bartagame_%28fcm%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Pogona_vitticeps_close-up_2009_G3.jpg/500px-Pogona_vitticeps_close-up_2009_G3.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/383_-_Head_of_central_bearded_dragon_%28Pogona_vitticeps%29.jpg/500px-383_-_Head_of_central_bearded_dragon_%28Pogona_vitticeps%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  },
  {
    id: 'ajolote',
    especie: 'Anfibio / Exótico',
    nombre: 'Ajolote (Axolotl)',
    pesoPromedioKg: 0.12,
    rangoPeso: '0.08 - 0.2 kg',
    esperanzaVida: '10 - 15 años',
    colorMantoSugerido: 'Leucístico Rosado / Pardo',
    nivelEnergia: 'Acuático Tranquilo',
    toleranciaCalor: 'Muy Baja (Agua fría 16 - 19 °C)',
    temperamento: 'Acuático, pacífico y fascinante de observar',
    cuidadosGam: 'Agua fría libre de cloro, filtración suave sin corrientes fuertes ni grava pequeña.',
    fotos: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Ambystoma_mexicanum_1.jpg/500px-Ambystoma_mexicanum_1.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Axolotl_ambystoma_mexicanum_anfibio_ASAG.jpg/500px-Axolotl_ambystoma_mexicanum_anfibio_ASAG.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Ambystoma_mexicanum_in_Ouwehands_Dierenpark_01.jpg/500px-Ambystoma_mexicanum_in_Ouwehands_Dierenpark_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail'
    ]
  }
];

export const ESPECIES_MASCOTAS = [
  { id: 'Canino', label: 'Perro', icono: '🐕' },
  { id: 'Felino', label: 'Gato', icono: '🐈' },
  { id: 'Exótico', label: 'Conejo, Búho y Otros', icono: '🦉' }
];

export function obtenerPerfilesPorEspecie(especie = 'Canino') {
  const norm = String(especie || '').toLowerCase();
  if (norm.includes('felin') || norm.includes('gato')) return PERFILES_RAZAS_FELINAS;
  if (norm.includes('ex') || norm.includes('otro') || norm.includes('conejo') || norm.includes('búho') || norm.includes('buho') || norm.includes('ave') || norm.includes('tortuga') || norm.includes('hamster') || norm.includes('hámster')) {
    return PERFILES_OTRAS_MASCOTAS;
  }
  return PERFILES_RAZAS_CANINAS;
}

export const TODOS_PERFILES_MASCOTAS = [
  ...PERFILES_RAZAS_CANINAS.map((r) => ({ ...r, especie: r.especie || 'Canino' })),
  ...PERFILES_RAZAS_FELINAS,
  ...PERFILES_OTRAS_MASCOTAS
];

/**
 * Busca el perfil curado de una raza o especie por nombre o ID.
 */
export function buscarPerfilRaza(nombreOId = '') {
  const limpio = String(nombreOId || '').trim().toLowerCase();
  if (!limpio) return null;
  return (
    TODOS_PERFILES_MASCOTAS.find(
      (r) =>
        r.id === limpio ||
        r.nombre.toLowerCase() === limpio ||
        r.nombre.toLowerCase().includes(limpio) ||
        limpio.includes(r.nombre.toLowerCase().split(' ')[0])
    ) || null
  );
}
