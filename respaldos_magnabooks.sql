--
-- PostgreSQL database dump
--

\restrict nuIRWJrictNGwhJtgDXKC7HWl89bSVknngqk5djgmQR2nwLOQXGkV2q8ViXIwjP

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: autores; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (1, 'Gabriel', 'Colombiana', 'García Márquez');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (2, 'Adela', 'Boliviana', 'Zamudio');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (3, 'Stephen', 'Estado Unidense', 'King');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (4, 'Miguel ', 'Español', 'De Cervantes');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (5, 'Antonio', 'Colombiana', 'Diaz');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (6, 'Jorge Luis', 'Argentina', 'Borges');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (7, 'Isabel', 'Chilena', 'Allende');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (8, 'Julio', 'Argentina', 'Cortázar');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (9, 'Mario', 'Peruana', 'Vargas Llosa');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (10, 'Horacio', 'Uruguaya', 'Quiroga');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (11, 'Luis', 'Español', 'Joyanes Aguilar');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (12, 'Luis', 'Español', 'Joyanes Aguilis');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (13, 'Juancho', 'Tipuanense', 'Lagarto');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (14, 'Pepe', 'Mexicano', 'Panda');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (15, 'Edmundo', 'Italiano', 'De Amicis');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (16, 'Dante', 'Italiano', 'Alighieri');
INSERT INTO public.autores (id, nombre, nacionalidad, apellido) VALUES (17, 'Raul', 'Boliviano', 'Botelho Gozalvez');


--
-- Data for Name: categorias; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.categorias (id, nombre, descripcion) VALUES (1, 'Ficción', 'Libros de novelas y literatura fantástica');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (2, 'Romance', 'Libros de romance');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (3, 'Novela negra', 'Policiales y Misterio');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (4, 'Ciencia Ficción', 'Ovnis y Aliens');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (5, 'Terror', 'miedo y suspenso');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (6, 'Historia', 'Libros de Estudio');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (7, 'Bieografias', 'La vida de personajes excelentes');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (8, 'Ciencia y Divulgación', 'Textos que explican conceptos científicos, descubrimientos y el funcionamiento del universo de forma accesible.');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (9, 'Filosofía', 'Obras que exploran cuestiones fundamentales sobre la existencia, el conocimiento, la ética y la mente.');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (10, 'Poesía', 'Obras literarias escritas en verso o prosa poética que expresan emociones y estética a través del lenguaje.');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (11, 'Programación', 'Informática y computadoras');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (12, 'comedia', 'chistes y risas');
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (13, 'Novela Nacional', NULL);
INSERT INTO public.categorias (id, nombre, descripcion) VALUES (14, 'Diarios', 'Historias Reales');


--
-- Data for Name: libros; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (17, 'Borrachera Verde', 20.00, 98, 17, '987-82552219646', 13, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfY_gQOxDc1wU95fmBLuTIJxKmlwap5X603dhuqayxq-x3benz4Od96-4&s=10');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (4, 'Caperucita Roja', 50.00, 41, 3, '789-26598496', 1, 'https://i.pinimg.com/736x/44/e4/97/44e497dea4b91a293c95173bde56060f.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (1, 'Cien años de soledad', 16.00, 19, 1, '978-0307474728', 1, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSXEqfmChQhvCrSqDeBCeyayoQF6QiA07I5JhujL7FNELBAIYe6oqAkLcCg&s=10');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (8, 'El amor en los tiempos del cólera', 14.00, 12, 1, '978-0307389732', 6, 'https://covers.openlibrary.org/b/isbn/9780307389732-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (9, 'La casa de los espíritus', 16.00, 14, 3, '978-1501117015', 4, 'https://covers.openlibrary.org/b/isbn/9781501117015-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (12, 'Cuentos de amor de locura y de muerte', 11.50, 16, 6, '978-8437604947', 5, 'https://covers.openlibrary.org/b/isbn/9788437604947-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (13, '1984', 14.50, 15, 8, '978-0451524935', 2, 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (6, 'El Principito', 25.00, 13, 2, '978-0304468468', 3, 'https://i.pinimg.com/736x/44/49/fa/4449fa8105c957a2cea0f41fd3b60d5c.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (3, 'Eso', 20.00, 26, 3, '958-498491984894', 3, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTy-v5BbfckWjLUhYt42xW2MAlvLe4lvKKPU4uqJSjnTw&s');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (10, 'Rayuela', 18.00, 37, 4, '978-8420431328', 7, 'https://covers.openlibrary.org/b/isbn/9788420431328-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (14, 'Clean Code', 24.00, 17, 9, '978-0132350884', 10, 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (15, 'Crepusculo', 50.00, 9, 5, '987-82552219646', 2, 'https://m.media-amazon.com/images/I/41tAYOJzIkL._AC_UF1000,1000_QL80_.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (7, 'El hobbit', 75.00, 29, 4, '978-0547928227', 4, 'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (16, 'La Divina Comedia', 66.00, 666, 16, '978-845565464', 12, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdBy4bTPAhki6bNrsr6v4fTFBAVYDfDiEnuWCXuKd4regqnxW_qkIrf6Ns&s=10');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (18, 'Corazon', 10.00, 20, 15, '987-78855999', 14, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSX-PnS3_rd8qv0o_2jbDRZvV2bWGAa23lgQ7Mrv0rQXED6DwEEUonAHkLS&s=10');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (11, 'La ciudad y los perros', 15.00, 0, 15, '978-0375705250', 3, 'https://covers.openlibrary.org/b/isbn/9780375705250-L.jpg');
INSERT INTO public.libros (id, titulo, precio, stock, "autorId", isbn, "categoriaId", portada) VALUES (5, 'Juan Salvador Gaviota', 20.00, 39, 2, '985-1949454594', 1, 'https://ricardobosque.wordpress.com/wp-content/uploads/2013/12/juan-salvador-gaviota-grande.jpg');


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (1, 'Juan Pérez', '74829104', 'juan.perez@gmail.com', now(), 'comprador', '2026-11-18 19:00:39.219822', '2026-11-18 19:00:39.219822', now(), NULL);
INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (6, 'Modesto Perez', '78524455', 'modesto@gmail.com', '$2b$10$2XTvVhHiSvMlKOaBDgyv3eOCHR4HlpVHvtiEjhbPe5d5dVnBM9zEi', 'comprador', '2026-11-19 16:32:25.391523', '2026-11-19 16:32:25.391523', now(), NULL);
INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (2, 'Juan Paredes', '74829105', 'juanp@gmail.com', '$2b$10$7AeDZEWJPg..t.ZSK5Xxtu361KS5JFkhr20opqEmke0S/mTWYff2O', 'vendedor', '2026-11-18 19:23:25.48672', '2026-11-30 04:16:25.659333', now(), '2026-11-30 04:16:25.655');
INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (4, 'Rolando Mota', '74946544', 'romo@gmail.com', '$2b$10$8jCbxXKbJQeBILCrx3tS/uKqROnVcTQ9OAYIIoUSOAPrPujNSlTSO', 'comprador', '2026-11-19 15:01:16.962102', '2026-11-30 04:20:01.497853', '2026-11-30 04:20:01.497853', NULL);
INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (5, 'Administrador', '77777777', 'admin@gmail.com', '$2b$10$joHtXIW/e/rlf1g.y.S1MeMcmrWjT/YtLSsPFNYdn5pganscXJfr6', 'vendedor', '2026-11-19 15:02:36.033545', '2026-12-02 16:12:03.646606', now(), '2026-12-02 16:12:03.645');
INSERT INTO public.usuarios (id, nombre, telefono, email, clave, rol, fecha_creacion, fecha_modificacion, fecha_eliminacion, ultima_sesion) VALUES (3, 'Pepe Nava', '78546214', 'pepna@gmail.com', '$2b$10$NjtxCGRCHc1TLTgVDXObJuiPJpEVt5W7GLBUBjC6mTZcSKny5VQI.', 'comprador', '2026-11-19 05:50:38.28588', '2026-12-02 16:17:22.83878', now(), '2026-12-02 16:17:22.838');


--
-- Data for Name: ventas; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (3, 20.00, '2026-11-19 07:48:54.799176', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (4, 70.00, '2026-11-19 07:54:29.588507', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (5, 41.00, '2026-11-19 17:02:22.844922', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (6, 72.00, '2026-11-19 18:11:32.107331', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (7, 48.00, '2026-11-19 18:11:56.022853', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (8, 74.00, '2026-11-19 20:02:20.012051', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (10, 256.00, '2026-11-19 20:10:00.604518', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (11, 198.50, '2026-11-19 20:11:10.792719', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (12, 165.00, '2026-11-29 23:56:31.742362', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (13, 140.00, '2026-11-30 00:01:09.21402', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (14, 15.00, '2026-11-30 00:30:22.765196', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (15, 100.00, '2026-12-02 13:56:20.86265', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (16, 20.00, '2026-12-02 14:39:40.576482', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (17, 20.00, '2026-12-02 14:45:19.831486', 'completado', 3);
INSERT INTO public.ventas (id, total, fecha_venta, estado, usuario_id) VALUES (18, 66.00, '2026-12-02 16:17:37.777267', 'completado', 3);


--
-- Data for Name: detalle_ventas; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (4, 1, 20.00, 20.00, 3, 3);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (5, 1, 50.00, 50.00, 4, 4);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (6, 1, 20.00, 20.00, 4, 3);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (7, 1, 11.50, 11.50, 5, 12);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (8, 1, 15.00, 15.00, 5, 11);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (9, 1, 14.50, 14.50, 5, 13);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (10, 5, 57.50, 11.50, 6, 12);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (11, 1, 14.50, 14.50, 6, 13);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (12, 3, 48.00, 16.00, 7, 1);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (13, 2, 48.00, 24.00, 8, 14);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (14, 1, 14.50, 14.50, 8, 13);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (15, 1, 11.50, 11.50, 8, 12);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (17, 1, 16.00, 16.00, 10, 1);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (18, 2, 40.00, 20.00, 10, 5);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (19, 3, 150.00, 50.00, 10, 4);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (20, 1, 50.00, 50.00, 10, 15);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (21, 3, 43.50, 14.50, 11, 13);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (22, 4, 80.00, 20.00, 11, 5);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (23, 2, 50.00, 25.00, 11, 6);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (24, 1, 25.00, 25.00, 11, 6);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (25, 11, 165.00, 15.00, 12, 11);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (26, 1, 15.00, 15.00, 13, 11);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (27, 1, 50.00, 50.00, 13, 15);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (28, 1, 75.00, 75.00, 13, 7);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (29, 1, 15.00, 15.00, 14, 11);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (30, 2, 100.00, 50.00, 15, 4);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (31, 1, 20.00, 20.00, 16, 17);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (32, 1, 20.00, 20.00, 17, 17);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (33, 1, 50.00, 50.00, 18, 4);
INSERT INTO public.detalle_ventas (id, cantidad, subtotal, precio_unitario, venta_id, libro_id) VALUES (34, 1, 16.00, 16.00, 18, 1);


--
-- Data for Name: editoriales; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.editoriales (id, nombre, ciudad, pais, direccion, telefono, correo) VALUES (1, 'Atenea', 'Lima', 'Peru', 'Av. Martin 123', '+45 16848484', 'contaatenea@gmail.com');
INSERT INTO public.editoriales (id, nombre, ciudad, pais, direccion, telefono, correo) VALUES (2, 'Librotec', 'Ayacucho', 'Peru', 'Calle Lucifer 666', '+85 565656565', 'contaclibrotec@gmail.com');
INSERT INTO public.editoriales (id, nombre, ciudad, pais, direccion, telefono, correo) VALUES (3, 'Colicheuque', 'Bogotá', 'Colombia', 'Av Raul Cisne 4444', '+85 999898', 'contacoli@gmail.com');


--
-- Data for Name: libro_editoriales; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.libro_editoriales (libro_id, editorial_id) VALUES (11, 1);
INSERT INTO public.libro_editoriales (libro_id, editorial_id) VALUES (16, 2);
INSERT INTO public.libro_editoriales (libro_id, editorial_id) VALUES (17, 1);
INSERT INTO public.libro_editoriales (libro_id, editorial_id) VALUES (18, 3);


--
-- Data for Name: opiniones; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.opiniones (id, comentario, calificacion, fecha_creacion, usuario_id, libro_id, editorial_id) VALUES (1, 'Buen libro recomendado', 5, '2026-11-30 05:16:50.894661', 3, 5, 1);
INSERT INTO public.opiniones (id, comentario, calificacion, fecha_creacion, usuario_id, libro_id, editorial_id) VALUES (2, 'Este libro de terror me dio miedo', 5, '2026-12-02 16:18:04.911433', 3, 3, 3);


--
-- Name: autores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.autores_id_seq', 17, true);


--
-- Name: categorias_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.categorias_id_seq', 14, true);


--
-- Name: detalle_ventas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.detalle_ventas_id_seq', 34, true);


--
-- Name: editoriales_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.editoriales_id_seq', 3, true);


--
-- Name: libros_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.libros_id_seq', 18, true);


--
-- Name: opiniones_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.opiniones_id_seq', 2, true);


--
-- Name: usuarios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.usuarios_id_seq', 6, true);


--
-- Name: ventas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.ventas_id_seq', 18, true);


--
-- PostgreSQL database dump complete
--

\unrestrict nuIRWJrictNGwhJtgDXKC7HWl89bSVknngqk5djgmQR2nwLOQXGkV2q8ViXIwjP

