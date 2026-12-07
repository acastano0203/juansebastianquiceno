// Textos legales: Política de Privacidad y Tratamiento de Datos, Términos y Condiciones (incluye términos de SMS)
// y el aviso de consentimiento de los formularios.
// Marcadores que reemplaza la página: {nombre} {documento} {marca} {correo} {whatsapp} {ciudad} {sitio}
// {privacidad} {terminos} {fecha}. Datos en src/config/legal.js.
// Requisitos cubiertos: Ley 1581 de 2012 y Decreto 1377 de 2013 (Colombia), Ley 1480 de 2011 (consumidor) y
// requisitos de las operadoras de EE. UU. para SMS (qué se recoge, cómo se usa, con quién se comparte,
// "el consentimiento de SMS no se comparte con terceros", frecuencia, tarifas, STOP y HELP).

export const LEGAL_MESSAGES = {
  es: {
    actualizado: 'Última actualización: {fecha}',
    volver: 'Volver al inicio',
    privacidad: {
      titulo: 'Política de Privacidad y Tratamiento de Datos',
      intro:
        'En este sitio ({sitio}) recogemos algunos datos personales para agendar sesiones, atender solicitudes de compra de café verde, inscribirte en nuestros cursos y comunicarnos contigo. Aquí te explicamos qué datos recogemos, para qué los usamos, con quién los compartimos y cuáles son tus derechos.',
      secciones: [
        {
          t: '1. Responsable del tratamiento',
          p: ['{nombre}{documento}, con domicilio en {ciudad}. Correo: {correo}. WhatsApp: {whatsapp}. Los mensajes de texto (SMS) se envían bajo el nombre {marca}.'],
        },
        {
          t: '2. Qué información recogemos',
          p: ['Solo pedimos lo necesario en cada formulario:'],
          lista: [
            'Datos de contacto: nombre, número de WhatsApp o teléfono y correo electrónico.',
            'Datos de la solicitud: tema de la sesión, fecha y hora elegidas, forma de contacto preferida y, si compras café verde, el lote, la cantidad de sacos y el lugar de entrega.',
            'Datos de la inscripción al curso: dirección, ciudad y país. Los pagos los procesa Stripe: nosotros no vemos ni guardamos los datos de tu tarjeta.',
            'Datos técnicos básicos: la página desde la que llegas, el idioma y la fecha de tu solicitud.',
          ],
        },
        {
          t: '3. Cómo usamos tu información',
          lista: [
            'Agendar, confirmar y recordarte tus sesiones.',
            'Responder tus solicitudes y cotizaciones de café verde.',
            'Darte acceso al curso y al aula virtual, y atenderte como alumno.',
            'Enviarte mensajes por WhatsApp, correo o SMS relacionados con tu solicitud: confirmaciones, recordatorios de cita, avisos de tu pedido y atención al cliente.',
            'Cumplir obligaciones legales y contables.',
          ],
        },
        {
          t: '4. Con quién compartimos tu información',
          p: [
            'No vendemos ni alquilamos tus datos. Solo los compartimos con proveedores que nos ayudan a prestar el servicio y que los tratan por nuestra cuenta: alojamiento y base de datos (Supabase, Vercel), pagos (Stripe) y mensajería (WhatsApp, correo y el proveedor de SMS). También podemos entregarlos a una autoridad que los pida conforme a la ley.',
          ],
        },
        {
          t: '5. Mensajes de texto (SMS)',
          p: [
            'El consentimiento para recibir SMS no se comparte con terceros ni afiliados con fines de marketing. Los números de teléfono y el consentimiento de SMS no se venden, alquilan ni comparten con terceros, salvo con los proveedores que nos permiten enviar los mensajes.',
            'Puedes dejar de recibir SMS en cualquier momento respondiendo STOP. Para ayuda, responde HELP o escríbenos a {correo}. Consulta los detalles en los Términos y Condiciones: {terminos}.',
          ],
        },
        {
          t: '6. Tus derechos',
          p: ['Como titular de los datos (Ley 1581 de 2012) puedes, en cualquier momento y sin costo:'],
          lista: [
            'Conocer, actualizar y corregir tus datos.',
            'Pedir prueba de la autorización que nos diste.',
            'Saber cómo hemos usado tus datos.',
            'Revocar la autorización o pedir que borremos tus datos, cuando no exista un deber legal de conservarlos.',
            'Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).',
          ],
        },
        {
          t: '7. Cómo ejercer tus derechos',
          p: [
            'Escríbenos a {correo} indicando tu nombre, el dato de contacto con el que te registraste y tu solicitud. Respondemos consultas en un plazo máximo de 10 días hábiles y reclamos en un máximo de 15 días hábiles, conforme a la ley.',
          ],
        },
        {
          t: '8. Cuánto tiempo guardamos tus datos y cómo los protegemos',
          p: [
            'Guardamos tus datos mientras sean necesarios para atender tu solicitud, prestarte el servicio y cumplir obligaciones legales. Usamos conexiones cifradas, acceso restringido al equipo autorizado y proveedores con estándares de seguridad reconocidos.',
          ],
        },
        {
          t: '9. Cambios a esta política',
          p: ['Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha de actualización.'],
        },
      ],
    },
    terminos: {
      titulo: 'Términos y Condiciones',
      intro:
        'Estos términos regulan el uso de {sitio} y de los servicios que ofrecemos en él: sesiones de diagnóstico, compra de café verde, cursos y mensajes de texto (SMS). Al enviar un formulario o comprar en este sitio, aceptas estos términos y nuestra Política de Privacidad ({privacidad}).',
      secciones: [
        {
          t: '1. Quiénes somos',
          p: ['El sitio es operado por {nombre}{documento}, {ciudad}. Contacto: {correo} · WhatsApp {whatsapp}.'],
        },
        {
          t: '2. Sesiones y reservas',
          p: [
            'Las sesiones agendadas en el sitio son una cita para conversar sobre tu caso. Te contactamos por el canal que elijas para confirmarla. Podemos reprogramarla si es necesario, avisándote con anticipación.',
          ],
        },
        {
          t: '3. Compra de café verde',
          p: [
            'Los precios publicados son de referencia, en dólares (USD), y están sujetos a disponibilidad, volumen y condiciones de entrega. Los puntajes de taza son de referencia y se confirman con la muestra. Agendar para reservar un lote no implica un pago ni una compra: la reserva, el precio final y la logística se confirman en la sesión y por escrito.',
          ],
        },
        {
          t: '4. Cursos y aula virtual',
          p: [
            'Al pagar el curso recibes acceso personal e intransferible al aula virtual. No está permitido compartir tu acceso ni copiar, descargar o distribuir el contenido. Las herramientas incluidas (Simulador y Cubicaje) están disponibles durante el tiempo indicado en la oferta del curso.',
            'Derecho de retracto: en compras a distancia puedes retractarte dentro de los 5 días hábiles siguientes a la compra, conforme al artículo 47 de la Ley 1480 de 2011. Para hacerlo, escríbenos a {correo}. Cualquier otra solicitud de reembolso se revisa caso por caso.',
          ],
        },
        {
          t: '5. Términos del servicio de SMS',
          p: [
            'Al aceptar recibir SMS desde un formulario web u otro medio, aceptas recibir mensajes de texto de {marca}. Esto incluye mensajes de atención al cliente, confirmaciones y recordatorios de cita, y avisos sobre tus solicitudes y pedidos.',
          ],
          lista: [
            'La frecuencia de los mensajes varía.',
            'Pueden aplicar tarifas de mensajes y datos.',
            'Para dejar de recibir mensajes, responde STOP en cualquier momento.',
            'Para ayuda, responde HELP o visita {sitio}/cafe-verde.',
            'Política de privacidad: {privacidad}. Términos del servicio: {terminos}.',
          ],
        },
        {
          t: '6. Propiedad intelectual',
          p: ['Los textos, videos, marcas, logotipos y herramientas del sitio pertenecen a su titular y no pueden usarse sin autorización.'],
        },
        {
          t: '7. Responsabilidad',
          p: [
            'La información del sitio, del simulador y del cubicaje es orientativa y no reemplaza una asesoría específica para tu operación. Los resultados de comercio exterior dependen de factores externos (mercados, regulaciones, logística) que no controlamos.',
          ],
        },
        {
          t: '8. Ley aplicable y cambios',
          p: [
            'Estos términos se rigen por las leyes de la República de Colombia. Podemos actualizarlos; la versión vigente es la publicada en esta página con su fecha.',
          ],
        },
      ],
    },
    consentimiento: {
      // Texto junto a la casilla obligatoria de cada formulario
      acepto: 'Acepto la {privacidad} y los {terminos}, y autorizo el tratamiento de mis datos para atender esta solicitud.',
      privacidad: 'Política de Privacidad',
      terminos: 'Términos y Condiciones',
      sms: 'Acepto recibir mensajes de WhatsApp y SMS de {marca} sobre mi solicitud (confirmaciones, recordatorios y atención). La frecuencia varía; pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar o HELP para ayuda.',
      error: 'Para continuar, acepta la Política de Privacidad y los Términos.',
      nuevaPestana: '(se abre en otra pestaña)',
    },
  },
  en: {
    actualizado: 'Last updated: {fecha}',
    volver: 'Back to home',
    privacidad: {
      titulo: 'Privacy Policy and Data Processing',
      intro:
        'On this website ({sitio}) we collect some personal information to schedule sessions, handle green coffee purchase requests, enroll you in our courses and communicate with you. Here we explain what we collect, how we use it, who we share it with and what your rights are.',
      secciones: [
        {
          t: '1. Data controller',
          p: ['{nombre}{documento}, based in {ciudad}. Email: {correo}. WhatsApp: {whatsapp}. Text messages (SMS) are sent under the name {marca}.'],
        },
        {
          t: '2. What information we collect',
          p: ['We only ask for what each form needs:'],
          lista: [
            'Contact details: name, WhatsApp or phone number and email address.',
            'Request details: session topic, chosen date and time, preferred contact method and, if you buy green coffee, the lot, number of bags and delivery place.',
            'Course enrollment details: address, city and country. Payments are processed by Stripe: we never see or store your card details.',
            'Basic technical data: the page you came from, your language and the date of your request.',
          ],
        },
        {
          t: '3. How we use your information',
          lista: [
            'To schedule, confirm and remind you of your sessions.',
            'To answer your requests and green coffee quotes.',
            'To give you access to the course and the online classroom, and support you as a student.',
            'To send you WhatsApp, email or SMS messages related to your request: confirmations, appointment reminders, order updates and customer care.',
            'To comply with legal and accounting obligations.',
          ],
        },
        {
          t: '4. Who we share your information with',
          p: [
            'We do not sell or rent your data. We only share it with providers that help us deliver the service and process it on our behalf: hosting and database (Supabase, Vercel), payments (Stripe) and messaging (WhatsApp, email and the SMS provider). We may also disclose it to an authority that requests it under the law.',
          ],
        },
        {
          t: '5. Text messages (SMS)',
          p: [
            'SMS consent is not shared with third parties or affiliates for marketing purposes. Phone numbers and SMS consent are not sold, rented or shared with third parties, except with the providers that allow us to send the messages.',
            'You can stop receiving SMS at any time by replying STOP. For help, reply HELP or email us at {correo}. See the details in the Terms and Conditions: {terminos}.',
          ],
        },
        {
          t: '6. Your rights',
          p: ['As the data subject (Colombian Law 1581 of 2012) you may, at any time and free of charge:'],
          lista: [
            'Access, update and correct your data.',
            'Request proof of the authorization you gave us.',
            'Know how we have used your data.',
            'Revoke your authorization or ask us to delete your data, when there is no legal duty to keep it.',
            'File complaints with Colombia’s Superintendence of Industry and Commerce (SIC).',
          ],
        },
        {
          t: '7. How to exercise your rights',
          p: [
            'Email us at {correo} with your name, the contact detail you registered with and your request. We answer inquiries within 10 business days and claims within 15 business days, as required by law.',
          ],
        },
        {
          t: '8. How long we keep your data and how we protect it',
          p: [
            'We keep your data as long as needed to handle your request, provide the service and meet legal obligations. We use encrypted connections, access limited to the authorized team and providers with recognized security standards.',
          ],
        },
        {
          t: '9. Changes to this policy',
          p: ['If we change this policy, we will publish the new version on this page with its update date.'],
        },
      ],
    },
    terminos: {
      titulo: 'Terms and Conditions',
      intro:
        'These terms govern the use of {sitio} and the services we offer on it: assessment sessions, green coffee purchases, courses and text messages (SMS). By submitting a form or buying on this site, you accept these terms and our Privacy Policy ({privacidad}).',
      secciones: [
        {
          t: '1. Who we are',
          p: ['The site is operated by {nombre}{documento}, {ciudad}. Contact: {correo} · WhatsApp {whatsapp}.'],
        },
        {
          t: '2. Sessions and bookings',
          p: [
            'Sessions booked on the site are an appointment to talk about your case. We contact you through the channel you choose to confirm it. We may reschedule it if needed, with prior notice.',
          ],
        },
        {
          t: '3. Green coffee purchases',
          p: [
            'Published prices are reference prices in US dollars (USD), subject to availability, volume and delivery terms. Cup scores are reference scores confirmed with the sample. Booking to reserve a lot is not a payment or a purchase: the reservation, final price and logistics are confirmed in the session and in writing.',
          ],
        },
        {
          t: '4. Courses and online classroom',
          p: [
            'When you pay for the course you get personal, non-transferable access to the online classroom. You may not share your access or copy, download or distribute the content. The included tools (Simulator and Load planning) are available for the period stated in the course offer.',
            'Right of withdrawal: for distance purchases you may withdraw within 5 business days after purchase, under article 47 of Colombian Law 1480 of 2011. To do so, email us at {correo}. Any other refund request is reviewed case by case.',
          ],
        },
        {
          t: '5. SMS Terms of Service',
          p: [
            'By opting into SMS from a web form or other medium, you are agreeing to receive SMS messages from {marca}. This includes SMS messages for customer care, appointment confirmations and reminders, and updates about your requests and orders.',
          ],
          lista: [
            'Message frequency varies.',
            'Message and data rates may apply.',
            'To opt out at any time, text STOP.',
            'For assistance, text HELP or visit {sitio}/cafe-verde.',
            'Privacy policy: {privacidad}. Terms of Service: {terminos}.',
          ],
        },
        {
          t: '6. Intellectual property',
          p: ['The texts, videos, trademarks, logos and tools on the site belong to their owner and may not be used without authorization.'],
        },
        {
          t: '7. Liability',
          p: [
            'The information on the site, the simulator and the load planner is for guidance and does not replace specific advice for your operation. Foreign trade results depend on external factors (markets, regulations, logistics) beyond our control.',
          ],
        },
        {
          t: '8. Governing law and changes',
          p: ['These terms are governed by the laws of the Republic of Colombia. We may update them; the current version is the one published on this page with its date.'],
        },
      ],
    },
    consentimiento: {
      acepto: 'I accept the {privacidad} and the {terminos}, and I authorize the processing of my data to handle this request.',
      privacidad: 'Privacy Policy',
      terminos: 'Terms and Conditions',
      sms: 'I agree to receive WhatsApp and SMS messages from {marca} about my request (confirmations, reminders and customer care). Message frequency varies; message and data rates may apply. Reply STOP to opt out or HELP for help.',
      error: 'To continue, please accept the Privacy Policy and the Terms.',
      nuevaPestana: '(opens in a new tab)',
    },
  },
};
