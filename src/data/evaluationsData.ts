import { Exercise, Lesson, Recipe } from '../types/culina';

const RECIPE_EVALUATION_EXERCISES: Record<string, Exercise[]> = {
  'rec-empanadas': [
    {
      id: 'eval-emp-1',
      type: 'multiple_choice',
      prompt: 'Al hornear las empanadas salteñas, ¿qué temperatura y tiempo garantizan masa dorada sin secar el jugo interno?',
      options: [
        'Horno fuerte a 230 °C durante 15 a 18 minutos',
        'Horno suave a 120 °C durante 55 minutos',
        'Horno apagado con calor residual 30 minutos',
        'Fritura en agua hirviendo durante 10 minutos',
      ],
      correctIndex: 0,
      explanation:
        'El calor alto sella rápido la masa exterior antes de que escape el caldo del relleno.',
    },
    {
      id: 'eval-emp-2',
      type: 'multiple_choice',
      prompt: '¿En qué momento se suman la cebolla de verdeo cruda y el huevo duro picado al recado?',
      options: [
        'Justo antes de armar, cuando el relleno ya está bien frío',
        'Al principio mientras se fríe la cebolla blanca en grasa caliente',
        'Encima de las empanadas ya salidas del horno',
        'Mezclados dentro del agua de cocción de las papas',
      ],
      correctIndex: 0,
      explanation:
        'Agregarlos al final en frío conserva el crujiente y color verde del verdeo.',
    },
    {
      id: 'eval-emp-3',
      type: 'multiple_choice',
      prompt: '¿Qué corte de carne y técnica de picado caracterizan a la empanada salteña tradicional?',
      options: [
        'Roast beef o nalga cortados en cubos pequeños a cuchillo',
        'Carne molida fina procesada tres veces',
        'Pechuga de pollo hervida y desmenuzada',
        'Lomo curado en sal sin cocción previa',
      ],
      correctIndex: 0,
      explanation:
        'El corte a cuchillo retiene mejor los jugos que la carne picada a máquina.',
    },
  ],
  'rec-milanesa': [
    {
      id: 'eval-mil-1',
      type: 'multiple_choice',
      prompt: '¿Dónde conviene escurrir las milanesas recién salidas del aceite para conservar su costra inferior crocante?',
      options: [
        'Sobre una rejilla metálica elevada para que circule el vapor',
        'Apiladas directamente unas sobre otras en un plato hondo',
        'Sumergidas 10 segundos en salsa de tomate fría',
        'Tapadas con un repasador húmedo',
      ],
      correctIndex: 0,
      explanation:
        'El papel o los platos planos atrapan vapor y reblandecen la base del empanado.',
    },
    {
      id: 'eval-mil-2',
      type: 'multiple_choice',
      prompt: '¿Cuánto tiempo se sumergen los filetes en la huevada antes de pasar por el pan rallado?',
      options: [
        'Unos 10 minutos para hidratar y aromatizar con ajo y perejil',
        '24 horas enteras en el congelador',
        'No se usa huevo, solo agua con sal',
        'Después de freír la carne en aceite',
      ],
      correctIndex: 0,
      explanation:
        'Diez minutos bastan para perfumar la carne y lograr que el pan rallado se adhiera parejo.',
    },
    {
      id: 'eval-mil-3',
      type: 'multiple_choice',
      prompt: 'En el último paso de la napolitana, ¿cómo se funde la muzzarella sin secar la carne?',
      options: [
        '4 minutos bajo grill fuerte solo para gratinar la cubierta',
        '35 minutos en horno medio a 150 °C',
        'Hervida en cacerola tapada con caldo',
        'A temperatura ambiente sin calor',
      ],
      correctIndex: 0,
      explanation:
        'La carne ya está cocida por la fritura; solo necesita un golpe breve de calor superior.',
    },
  ],
  'rec-locro': [
    {
      id: 'eval-loc-1',
      type: 'multiple_choice',
      prompt: '¿Cuánto tiempo mínimo requieren de remojo previo el maíz blanco pisado y los porotos pallares?',
      options: [
        '12 horas desde la noche anterior',
        '10 minutos en agua tibia',
        'No necesitan remojo antes de ir a la olla',
        '5 minutos en aceite de oliva',
      ],
      correctIndex: 0,
      explanation:
        'El remojo prolongado ablanda la piel y unifica los tiempos de cocción en olla.',
    },
    {
      id: 'eval-loc-2',
      type: 'multiple_choice',
      prompt: '¿Qué textura debe tener el zapallo cabutia hacia el final de las 2 horas de cocción?',
      options: [
        'Deshecho e integrado para dar cuerpo cremoso al caldo',
        'Completamente crudo y firme al diente',
        'Tostado aparte al horno seco',
        'Retirado y descartado de la preparación',
      ],
      correctIndex: 0,
      explanation:
        'El zapallo desintegrado junto al almidón del maíz espesa de forma natural el locro.',
    },
    {
      id: 'eval-loc-3',
      type: 'multiple_choice',
      prompt: '¿Cómo se prepara el quiquirimichi sin quemar el pimentón?',
      options: [
        'Retirando la sartén del fuego antes de incorporar el pimentón y el ají molido',
        'Tostando el pimentón en sartén seca humeante durante 5 minutos',
        'Hirviendo el pimentón con los porotos desde el inicio',
        'Licuando el pimentón con hielo y crema',
      ],
      correctIndex: 0,
      explanation:
        'El calor residual del aceite tibio libera color y aroma sin amargar la especia.',
    },
  ],
  'rec-carbonara': [
    {
      id: 'eval-car-1',
      type: 'multiple_choice',
      prompt: '¿Cuál es el umbral aproximado de temperatura que NO debes superar al emulsionar las yemas?',
      options: [
        'Alrededor de 68 °C para evitar que coagulen como huevo revuelto',
        '250 °C de horno fuerte',
        '0 °C con cubos de hielo',
        '120 °C de fritura profunda',
      ],
      correctIndex: 0,
      explanation:
        'Por encima de 68–70 °C las proteínas de la yema cuajan y rompen la sedosidad de la salsa.',
    },
    {
      id: 'eval-car-2',
      type: 'multiple_choice',
      prompt: '¿Qué líquido se añade junto con la pasta de yema y pecorino para ajustar la cremosidad?',
      options: [
        'Agua almidonada de la cocción de los spaghetti',
        'Crema de leche batida fría',
        'Leche entera sin sal',
        'Jugo de limón exprimido',
      ],
      correctIndex: 0,
      explanation:
        'El almidón disuelto en el agua ayuda a ligar grasa y queso en una emulsión estable.',
    },
    {
      id: 'eval-car-3',
      type: 'multiple_choice',
      prompt: '¿Cómo conviene empezar a dorar el guanciale para rendir su grasa sin quemarlo?',
      options: [
        'Desde sartén fría a fuego medio-bajo',
        'En sartén humeante con manteca hirviendo',
        'Hervido en agua con la pasta',
        'Crudo directamente sobre el plato servido',
      ],
      correctIndex: 0,
      explanation:
        'Empezar en frío funde la grasa gradualmente y deja los cubos parejos y crujientes.',
    },
  ],
  'rec-risotto': [
    {
      id: 'eval-ris-1',
      type: 'multiple_choice',
      prompt: '¿Cómo se nota que la tostatura inicial del arroz Carnaroli está lista para desglasar?',
      options: [
        'Los bordes del grano se vuelven translúcidos y nacarados manteniendo centro blanco',
        'Los granos se ponen negros y humean',
        'El arroz se disuelve en puré',
        'Aumenta al triple de volumen en seco',
      ],
      correctIndex: 0,
      explanation:
        'La tostatura sella el exterior del grano para que resista la cocción sin abrirse demasiado rápido.',
    },
    {
      id: 'eval-ris-2',
      type: 'multiple_choice',
      prompt: '¿Por qué los hongos porcini secos hidratados aportan tanto sabor al risotto?',
      options: [
        'Su líquido de remojo colado se suma al caldo caliente',
        'Reemplazan por completo el arroz',
        'Se añaden secos y crudos al final sin hidratar',
        'Se fríen en azúcar',
      ],
      correctIndex: 0,
      explanation:
        'El agua de hidratación concentra compuestos umami que perfuman cada grano desde adentro.',
    },
    {
      id: 'eval-ris-3',
      type: 'multiple_choice',
      prompt: '¿En qué temperatura debe estar la manteca durante el mantecato final?',
      options: [
        'Bien fría en cubos con el fuego apagado',
        'Humeante y quemada a fuego máximo',
        'Hervida junto al vino blanco al principio',
        'No se usa manteca ni queso en el mantecato',
      ],
      correctIndex: 0,
      explanation:
        'El choque térmico al batir manteca fría genera una emulsión brillante y aireada.',
    },
  ],
  'rec-focaccia': [
    {
      id: 'eval-foc-1',
      type: 'multiple_choice',
      prompt: '¿Qué función cumplen los 3 ciclos de pliegues cada 30 minutos en la masa de focaccia?',
      options: [
        'Desarrollar fuerza en el gluten sin necesidad de amasado pesado en mesada',
        'Deshidratar por completo la harina',
        'Matar la levadura antes del horno',
        'Eliminar el aceite de oliva de la placa',
      ],
      correctIndex: 0,
      explanation:
        'Las masas de alta hidratación responden mejor a pliegues suaves con reposos intermedios.',
    },
    {
      id: 'eval-foc-2',
      type: 'multiple_choice',
      prompt: '¿Qué proporción básica compone la salamoia que va en los hoyuelos?',
      options: [
        'Partes iguales de aceite de oliva y agua batidos en emulsión',
        'Solo harina seca espolvoreada',
        'Manteca derretida con azúcar impalpable',
        'Vinagre balsámico puro',
      ],
      correctIndex: 0,
      explanation:
        'La salamoia crea corteza crujiente y evita que las hierbas se arrebaten en el horno a 220 °C.',
    },
    {
      id: 'eval-foc-3',
      type: 'multiple_choice',
      prompt: '¿Cuándo se hunden las yemas de los dedos para formar los hoyuelos característicos?',
      options: [
        'Después de estirar en placa y dejar levar 1 hora hasta duplicar volumen',
        'Apenas mezclas harina y agua en el bol inicial',
        'Cuando el pan ya salió cocido del horno',
        'Antes de agregar la levadura',
      ],
      correctIndex: 0,
      explanation:
        'Hundir los dedos sobre la masa ya levada distribuye los gases y retiene la emulsión en cada cavidad.',
    },
  ],
  'rec-tacos-pastor': [
    {
      id: 'eval-tac-1',
      type: 'multiple_choice',
      prompt: '¿Qué ingrediente del adobo aporta el tono rojo terroso y el aroma cítrico característico del pastor?',
      options: [
        'La combinación de chiles guajillo hidratados, pasta de achiote y jugo de naranja',
        'Cacao amargo y crema de leche',
        'Perejil, ajo y pan rallado',
        'Salsa de soja con miel',
      ],
      correctIndex: 0,
      explanation:
        'El achiote y el guajillo equilibrados con acidez de naranja y vinagre forman la base del adobo.',
    },
    {
      id: 'eval-tac-2',
      type: 'multiple_choice',
      prompt: '¿Cómo debe estar la plancha o sartén de hierro al sellar las láminas de cerdo marinadas?',
      options: [
        'Bien caliente para caramelizar bordes rápido sin hervir la carne en su adobo',
        'Fría y tapada con medio litro de agua',
        'A baño María suave',
        'Solo tibia para que no tome color',
      ],
      correctIndex: 0,
      explanation:
        'La alta temperatura genera reacción de Maillard imitando el dorado exterior del trompo.',
    },
    {
      id: 'eval-tac-3',
      type: 'multiple_choice',
      prompt: '¿Qué guarnición fresca se coloca sobre el cerdo y la piña asada en el taco terminado?',
      options: [
        'Cebolla blanca en cubitos, cilantro fresco y gotas de limón',
        'Queso muzzarella gratinado y jamón',
        'Merengue suizo tostado',
        'Papa hervida y huevo duro',
      ],
      correctIndex: 0,
      explanation:
        'El trío de cebolla cruda, cilantro y limón aporta frescura y crujiente inmediato.',
    },
  ],
  'rec-guacamole': [
    {
      id: 'eval-gua-1',
      type: 'multiple_choice',
      prompt: '¿Qué técnica evita que la textura del guacamole termine pareciendo un puré liso industrial?',
      options: [
        'Moler primero los aromáticos con sal y luego aplastar la palta de forma gruesa',
        'Pasar todos los ingredientes por licuadora 3 minutos',
        'Hervir la palta antes de pisarla',
        'Agregar agua caliente y maicena',
      ],
      correctIndex: 0,
      explanation:
        'Dejar trozos visibles de palta ofrece contraste cremoso y firme en cada bocado.',
    },
    {
      id: 'eval-gua-2',
      type: 'multiple_choice',
      prompt: '¿Para qué se retiran las semillas del tomate redondo antes de integrarlo?',
      options: [
        'Para evitar que suelte exceso de agua y diluya el guacamole',
        'Porque las semillas endurecen la cebolla',
        'Para cambiar el color de la palta a rojo',
        'Porque el limón no mezcla con semillas',
      ],
      correctIndex: 0,
      explanation:
        'Usar solo la pulpa firme del tomate suma frescura sin aguar el molcajete.',
    },
    {
      id: 'eval-gua-3',
      type: 'multiple_choice',
      prompt: '¿Cuándo conviene integrar el jugo de lima sobre la pulpa de palta?',
      options: [
        'De inmediato al aplastarla para frenar la oxidación',
        'Dos horas después de servir en la mesa',
        'Antes de pelar el chile serrano',
        'Solo si se va a hornear después',
      ],
      correctIndex: 0,
      explanation:
        'El ácido ascórbico y el pH ácido de la lima preservan el color verde brillante.',
    },
  ],
  'rec-mole': [
    {
      id: 'eval-mol-1',
      type: 'multiple_choice',
      prompt: '¿Qué ingredientes ayudan a espesar y dar cuerpo aterciopelado a la salsa del mole poblano?',
      options: [
        'Almendras, sésamo tostado, tortilla de maíz frita y pan tostado licuados',
        'Gelatina sin sabor disuelta en agua fría',
        'Claras batidas a nieve',
        'Queso parmesano rallado',
      ],
      correctIndex: 0,
      explanation:
        'Los frutos secos y la tortilla aportan grasas naturales y almidones que ligan el mole.',
    },
    {
      id: 'eval-mol-2',
      type: 'multiple_choice',
      prompt: '¿Por qué es importante colar la salsa después de licuar los chiles hidratados y semillas?',
      options: [
        'Para retirar pieles o fibras gruesas y lograr una textura sedosa',
        'Para quitar todo el sabor del caldo',
        'Para enfriarla debajo de 0 °C',
        'Para separar el pollo del hueso',
      ],
      correctIndex: 0,
      explanation:
        'Un colado fino deja la salsa brillante y homogénea al paladar.',
    },
    {
      id: 'eval-mol-3',
      type: 'multiple_choice',
      prompt: '¿Qué líquido conviene usar para hidratar los chiles tostados y ajustar la salsa?',
      options: [
        'El mismo caldo caliente donde se pochó el pollo con aromáticos',
        'Leche fría con vainilla',
        'Vinagre blanco puro',
        'Aceite de fritura reutilizado',
      ],
      correctIndex: 0,
      explanation:
        'Aprovechar el fondo de ave une las notas especiadas con un sabor profundo.',
    },
  ],
  'rec-lemon-pie': [
    {
      id: 'eval-lem-1',
      type: 'multiple_choice',
      prompt: 'En la masa sablée, ¿qué sucede si amasas en exceso la manteca con la harina?',
      options: [
        'Se desarrolla gluten y la tarta queda elástica y dura en lugar de quebradiza',
        'La masa se vuelve más crocante y arenosa',
        'El azúcar impalpable se convierte en merengue',
        'No necesita frío antes de hornear',
      ],
      correctIndex: 0,
      explanation:
        'Solo se arena la manteca fría y se une suavemente con la yema sin trabajar el gluten.',
    },
    {
      id: 'eval-lem-2',
      type: 'multiple_choice',
      prompt: '¿Por qué se hornea a blanco la base con peso antes de volcar el curd de limón?',
      options: [
        'Para evitar que los bordes bajen o el fondo se infle durante el horneado',
        'Para quemar la manteca en la superficie',
        'Para cocinar el merengue al mismo tiempo',
        'Para disolver la ralladura de limón',
      ],
      correctIndex: 0,
      explanation:
        'El peso mantiene la base plana y cocida antes de recibir el relleno húmedo.',
    },
    {
      id: 'eval-lem-3',
      type: 'multiple_choice',
      prompt: '¿Cómo verificas que el baño María del merengue suizo está listo para pasar a batidora?',
      options: [
        'Al tacto ya no se sienten cristales de azúcar y alcanza ~60 °C',
        'Cuando las claras están completamente sólidas y blancas',
        'Cuando hierve fuerte el agua tocando el bol',
        'Apenas juntas claras y azúcar en frío',
      ],
      correctIndex: 0,
      explanation:
        'La disolución completa del azúcar en tibio garantiza un merengue firme que no llora.',
    },
  ],
  'rec-volcan': [
    {
      id: 'eval-vol-1',
      type: 'multiple_choice',
      prompt: '¿Qué tiempo y temperatura de horneado mantienen el centro líquido en los moldes refrigerados?',
      options: [
        '9 a 10 minutos exactos a 200 °C',
        '40 minutos a 150 °C',
        '3 minutos en microondas frío',
        '1 hora a baño María tapado',
      ],
      correctIndex: 0,
      explanation:
        'Ese lapso breve cuaja una pared delgada mientras el interior sigue fundido.',
    },
    {
      id: 'eval-vol-2',
      type: 'multiple_choice',
      prompt: '¿Con qué movimiento se integra la harina tamizada después del chocolate tibio?',
      options: [
        'Movimientos envolventes suaves con espátula para no bajar el aire batido',
        'Batido a velocidad máxima durante 8 minutos',
        'Amasado en mesada con rodillo',
        'Licuado con agua helada',
      ],
      correctIndex: 0,
      explanation:
        'Conservar el aire del batido de huevos aporta ligereza a la corteza del volcán.',
    },
    {
      id: 'eval-vol-3',
      type: 'multiple_choice',
      prompt: '¿Por qué se espolvorea cacao amargo sobre la manteca del molde en lugar de harina?',
      options: [
        'Evita marcas blancas en el exterior oscuro y potencia el sabor a chocolate',
        'Actúa como levadura química',
        'Impide que el chocolate derrita',
        'Endulza la corteza como caramelo',
      ],
      correctIndex: 0,
      explanation:
        'Mantiene el acabado uniforme oscuro al desmoldar en caliente.',
    },
  ],
  'rec-flan': [
    {
      id: 'eval-fla-1',
      type: 'multiple_choice',
      prompt: '¿Por qué no debemos revolver el azúcar con cuchara mientras se forma el caramelo seco?',
      options: [
        'Para evitar que cristalice en grumos duros alrededor del utensilio',
        'Porque el caramelo se vuelve ácido',
        'Para que tarde 2 horas más en fundirse',
        'Porque el molde se derrite',
      ],
      correctIndex: 0,
      explanation:
        'Basta mover suavemente la sartén u olla por el mango hasta lograr tono ámbar parejo.',
    },
    {
      id: 'eval-fla-2',
      type: 'multiple_choice',
      prompt: '¿Cómo sabemos que el flan está en su punto justo para retirar del baño María?',
      options: [
        'Los bordes están cuajados y el centro tiembla suavemente como gelatina firme',
        'Cuando la superficie está completamente reseca y agrietada',
        'Apenas pasan 5 minutos en el horno',
        'Cuando el caramelo sube por encima',
      ],
      correctIndex: 0,
      explanation:
        'Con el enfriado posterior termina de afirmar manteniendo textura cremosa.',
    },
    {
      id: 'eval-fla-3',
      type: 'multiple_choice',
      prompt: '¿Qué paso previo elimina chalazas o restos de clara sin mezclar antes de volcar al molde?',
      options: [
        'Colar la mezcla de huevos, azúcar y leche tibia',
        'Batir a punto nieve durante 10 minutos',
        'Congelar la leche antes de mezclar',
        'Agregar polvo de hornear',
      ],
      correctIndex: 0,
      explanation:
        'El colado entrega una preparación uniforme y sedosa.',
    },
  ],
  'rec-masa-madre': [
    {
      id: 'eval-mas-1',
      type: 'multiple_choice',
      prompt: 'En nuestra fórmula de hidratación al 75% (500 g harina total / 375 ml agua), ¿cuándo se incorpora la sal?',
      options: [
        'Después de la autólisis de 45 minutos, disuelta con los últimos 25 ml de agua',
        'Antes de hidratar la harina con el agua inicial',
        'Espolvoreada sobre la corteza después de hornear',
        'No lleva sal',
      ],
      correctIndex: 0,
      explanation:
        'Retrasar la sal permite que las proteínas se hidraten libremente durante la autólisis.',
    },
    {
      id: 'eval-mas-2',
      type: 'multiple_choice',
      prompt: '¿Cómo se hornea en olla de hierro para lograr máxima expansión y corteza con ampollas?',
      options: [
        '20 minutos tapada a 250 °C (vapor atrapado) y luego 20 minutos destapada a 220 °C',
        '40 minutos en horno frío sin tapa',
        'Solo 10 minutos a 140 °C',
        'Sumergida la masa en aceite hirviendo',
      ],
      correctIndex: 0,
      explanation:
        'El vapor inicial mantiene la piel flexible mientras el pan crece; destapar luego dora y vuelve crujiente la corteza.',
    },
    {
      id: 'eval-mas-3',
      type: 'multiple_choice',
      prompt: '¿Qué aporta la fermentación en frío (12 a 16 horas a 4 °C) antes de hornear?',
      options: [
        'Sabor más complejo, mejor digestibilidad y firmeza para realizar un greñado limpio',
        'Elimina todo el sabor de la masa madre',
        'Desarma la red de gluten por completo',
        'Evita tener que precalentar el horno',
      ],
      correctIndex: 0,
      explanation:
        'La masa fría mantiene su tensión al salir del banetón y facilita el corte con cuchilla.',
    },
  ],
  'rec-medialunas': [
    {
      id: 'eval-med-1',
      type: 'multiple_choice',
      prompt: '¿Cuántas vueltas simples y qué descanso en frío entre ellas lleva nuestro empaste hojaldrado?',
      options: [
        '3 vueltas simples refrigerando 40 minutos entre cada una',
        '1 vuelta sin frío directo al horno',
        '12 vueltas seguidas sobre hornalla caliente',
        'Ninguna vuelta, se licua la manteca',
      ],
      correctIndex: 0,
      explanation:
        'El frío intermedio relaja la masa y mantiene firme la manteca para crear capas definidas.',
    },
    {
      id: 'eval-med-2',
      type: 'multiple_choice',
      prompt: 'Al cortar y enrollar los triángulos de 4 mm, ¿qué error debemos evitar en los bordes?',
      options: [
        'Aplastar o sellar los cortes laterales con los dedos, para que abran las capas',
        'Curvar las puntas hacia adentro',
        'Fermentar hasta que dupliquen volumen',
        'Usar horno precalentado a 200 °C',
      ],
      correctIndex: 0,
      explanation:
        'Dejar las capas laterales libres permite que el vapor levante el hojaldre en el horno.',
    },
    {
      id: 'eval-med-3',
      type: 'multiple_choice',
      prompt: '¿Cuándo se pincelan las medialunas con el almíbar liviano?',
      options: [
        'Apenas salen calientes del horno',
        'Antes de entrar a fermentar',
        'Al día siguiente cuando están frías',
        'Dentro de la masa antes del empaste',
      ],
      correctIndex: 0,
      explanation:
        'El calor residual seca ligeramente el excedente líquido dejando un glaseado brillante.',
    },
  ],
  'rec-baguette': [
    {
      id: 'eval-bag-1',
      type: 'multiple_choice',
      prompt: '¿Qué ingredientes componen el prefermento poolish preparado 12 horas antes?',
      options: [
        '150 g de harina, 150 ml de agua y 0,5 g de levadura seca',
        'Manteca, azúcar y yemas batidas',
        'Sal marina y aceite de oliva únicamente',
        '500 g de harina sin agua',
      ],
      correctIndex: 0,
      explanation:
        'El poolish al 100% de hidratación con mínima levadura aporta dulzor cereal y miga aireada.',
    },
    {
      id: 'eval-bag-2',
      type: 'multiple_choice',
      prompt: '¿Cómo deben trazarse los 5 cortes del greñado sobre la barra formada?',
      options: [
        'Superpuestos ligeramente y casi paralelos al eje longitudinal de la baguette',
        'Transversales formando una cruz cerrada en un solo extremo',
        'Perforando hasta la base de la bandeja',
        'Sin ningún corte',
      ],
      correctIndex: 0,
      explanation:
        'Ese ángulo estrecho permite que la baguette expanda hacia arriba con orejas doradas.',
    },
    {
      id: 'eval-bag-3',
      type: 'multiple_choice',
      prompt: '¿Por qué descansan las barras formadas 40 minutos sobre lienzo enharinado antes de entrar al horno?',
      options: [
        'Para recuperar aireación final manteniendo su forma alargada',
        'Para que se sequen como tostadas',
        'Para derretir la levadura',
        'Para evitar usar vapor en el horneado',
      ],
      correctIndex: 0,
      explanation:
        'El lienzo sostiene los laterales para que la masa crezca hacia arriba y no se aplaste.',
    },
  ],
  'rec-bowl-quinoa': [
    {
      id: 'eval-bow-1',
      type: 'multiple_choice',
      prompt: '¿Cuál es el indicador visual de que la quinoa está bien lavada antes de ir a la olla?',
      options: [
        'El agua del enjuague sale transparente y sin espuma de saponinas',
        'Los granos flotan completamente secos',
        'La quinoa cambia de color blanco a rojo',
        'Se convierte en pasta espesa en frío',
      ],
      correctIndex: 0,
      explanation:
        'Desaparecer la espuma confirma que se retiró el recubrimiento amargo natural.',
    },
    {
      id: 'eval-bow-2',
      type: 'multiple_choice',
      prompt: '¿A qué temperatura aproximada del agua y durante cuánto tiempo escalfamos los huevos?',
      options: [
        '85 °C con burbujas pequeñas en el fondo durante 3 minutos',
        '100 °C en hervor violento durante 12 minutos',
        '40 °C durante 30 segundos',
        'En aceite a 190 °C',
      ],
      correctIndex: 0,
      explanation:
        'El agua serena mantiene la clara unida alrededor de una yema fluida.',
    },
    {
      id: 'eval-bow-3',
      type: 'multiple_choice',
      prompt: '¿Cómo logramos caramelizar los cubos de batata sin freírlos?',
      options: [
        'Asándolos al horno a 210 °C durante 22 minutos con oliva y pimentón',
        'Hirviéndolos tapados en agua sin sal',
        'Licuándolos crudos con el yogur',
        'Refrigerándolos 1 hora',
      ],
      correctIndex: 0,
      explanation:
        'El calor seco de horno concentra dulzor y dora los bordes de la batata.',
    },
  ],
  'rec-salmon': [
    {
      id: 'eval-sal-1',
      type: 'multiple_choice',
      prompt: 'Al apoyar la piel del salmón en la sartén caliente, ¿qué hacemos los primeros 15 segundos?',
      options: [
        'Presionar suavemente el lomo con espátula para evitar que la piel se arquee',
        'Dar vuelta el filete tres veces seguidas',
        'Verter medio vaso de agua fría encima',
        'Apagar la hornalla de inmediato',
      ],
      correctIndex: 0,
      explanation:
        'La contracción inicial de la piel tiende a curvar el filete; sostenerla asegura contacto parejo.',
    },
    {
      id: 'eval-sal-2',
      type: 'multiple_choice',
      prompt: '¿Cuándo se sala el filete con piel seca para proteger su crocancia?',
      options: [
        'Justo antes de llevarlo a la sartén caliente',
        'Dos horas antes para que suelte mucha agua en la piel',
        'Nunca se usa sal ni limón',
        'Dentro del congelador',
      ],
      correctIndex: 0,
      explanation:
        'Salar con demasiada antelación extrae humedad superficial que impide dorar la piel.',
    },
    {
      id: 'eval-sal-3',
      type: 'multiple_choice',
      prompt: '¿Cuánto tiempo se cocina del lado de la carne luego de voltearlo al final?',
      options: [
        'Solo 60 a 90 segundos para conservar el centro jugoso',
        '15 minutos a fuego fuerte',
        '25 minutos tapado con caldo',
        'No se cocina en absoluto ese lado ni 1 segundo',
      ],
      correctIndex: 0,
      explanation:
        'El 80% de la cocción ya ocurrió desde la piel; un toque breve sella la cara superior.',
    },
  ],
  'rec-crema-calabaza': [
    {
      id: 'eval-cre-1',
      type: 'multiple_choice',
      prompt: '¿A qué temperatura y tiempo asamos la calabaza, zanahoria y cebolla morada antes de licuar?',
      options: [
        '25 minutos a 200 °C para evaporar agua y caramelizar azúcares',
        '5 minutos a 90 °C',
        'No se cocinan antes de licuar',
        '40 minutos hervidas en 3 litros de agua',
      ],
      correctIndex: 0,
      explanation:
        'Asar concentra sabor dulce y evita una sopa aguada sin recurrir a crema de leche.',
    },
    {
      id: 'eval-cre-2',
      type: 'multiple_choice',
      prompt: '¿Qué ingrediente se añade al final mientras se procesa para emulsionar y dar brillo sedoso?',
      options: [
        '1 cucharada de aceite de oliva',
        '200 g de harina cruda',
        'Hielo picado',
        'Claras de huevo sin cocinar',
      ],
      correctIndex: 0,
      explanation:
        'La turbulencia de la licuadora dispersa el oliva en microgotas creando cuerpo cremoso.',
    },
    {
      id: 'eval-cre-3',
      type: 'multiple_choice',
      prompt: '¿Qué elemento aporta contraste crocante al servir la crema caliente en el plato?',
      options: [
        'Semillas de calabaza tostadas por encima',
        'Puré de papa frío en el fondo',
        'Azúcar impalpable',
        'Hojas de gelatina',
      ],
      correctIndex: 0,
      explanation:
        'El crocante de las semillas tostadas equilibra la textura aterciopelada de la crema.',
    },
  ],
};

export function createFinalEvaluationLesson(recipe: Recipe): Lesson {
  const exercises = RECIPE_EVALUATION_EXERCISES[recipe.id] || [
    {
      id: `eval-fallback-${recipe.id}`,
      type: 'multiple_choice',
      prompt: `¿Cuál es la clave técnica principal al preparar ${recipe.title}?`,
      options: [
        recipe.culinaryTip,
        'Cocinar siempre a temperatura mínima sin control de tiempos',
        'Omitir la preparación previa de ingredientes',
      ],
      correctIndex: 0,
      explanation: recipe.culinaryTip,
    },
  ];

  return {
    id: `eval-${recipe.id}`,
    bookId: recipe.bookId,
    recipeId: recipe.id,
    title: `Evaluación final: ${recipe.title}`,
    subtitle: 'Supera al menos el 67% de aciertos para dominar esta receta',
    category: recipe.category,
    xpReward: 60,
    estimatedMinutes: 3,
    exercises,
  };
}
