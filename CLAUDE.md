# Coworking Room Booking App

## Descripción del proyecto

MVP Aplicación web responsive (mobile-first) para gestionar las reservas de la única sala de reuniones de un coworking. Permite a los usuarios ver la disponibilidad, reservar franjas horarias y cancelar sus propias reservas.

## Business Requirements

- Un usuario super admin sera creado por defecto y tendra permisos para crear usuarios
- El admin creara un usuario a traves de una vista protegida de admin, despues de crearlo podra enviar via email las creedenciales al nuevo usuario, tendra una tabla con los usuarios y los podra desactivar.
- Cada usuario puede hacer login con un email y password 
- Una vez dentro el usuario podra reservar la sala del coworking
- Podra reservar la sala por 30, 45 y 60 minutos, teniendo un logica de cooldown de reserva
- Cooldown de reserva signica: no puedes reservar la sala hasta dentro 2 horas depues de tu reserva
- Cada usuario tendra una vista basica de perfil donde podra cambiar su contraseña y datos personales
- Cada usuario podra eliminar una reserva de la sala realizada
- El admin al mismo tiempo tendra todos estos permisos igualmente

## Technical Details

- Lo haremos con Vue.3 utilzando nuxt.js, su version mas estable para el frontent
- El scalfolding inicial de cada projecto sera el mas sencillo y libiano, siguiente la filososia vue.js de comenzar de manera progresvisa y sencilla
- Antes de instalar cualquier librería externa, consultarlo con el desarrollador
- El backend se hara de manera super sencilla con nest.js
- La BBDD se hara con postgeress y la desplegaremos en docker
- El frontend tendra su carpeta llamada /frontend y el back /backend
- Tendremos test unitarios para cada projecto
- Los estilos correran mediante tailwind.css y shadcn y el archivo Design.md que crearemos

## Strategy

1. Write plan with success criteria for each phase to be checked off. Include project scaffolding, including .gitignore, and rigorous unit testing.
2. Execute the plan ensuring all critiera are met
3. Carry out extensive integration testing with Playwright or similar, fixing defects
4. Only complete when the MVP is finished and tested, with the server running and ready for the user

## Coding standards

1. Use latest versions of libraries and idiomatic approaches as of today
2. Keep it simple - NEVER over-engineer, ALWAYS simplify, NO unnecessary defensive programming. No extra features - focus on simplicity.
3. Be concise. Keep README minimal. IMPORTANT: no emojis ever