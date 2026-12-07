import os
import sqlite3


def inicializar_bd():
    """Crea el archivo forrajeria.db y sus tablas si no existen."""
    db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "forrajeria.db")
    conexion = sqlite3.connect(db_path)
    cursor = conexion.cursor()

    cursor.execute("PRAGMA foreign_keys = ON;")

    # 1. Tablas independientes
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS CATEGORIA (
            ID_Categoria INTEGER PRIMARY KEY AUTOINCREMENT,
            Nombre_Categoria TEXT NOT NULL
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS USUARIO (
            ID_Usuario INTEGER PRIMARY KEY AUTOINCREMENT,
            Nombre_Usuario TEXT NOT NULL,
            Contrasena TEXT NOT NULL,
            Rol TEXT NOT NULL
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS CLIENTE (
            ID_Cliente INTEGER PRIMARY KEY AUTOINCREMENT,
            Nombre_Completo TEXT NOT NULL,
            Lista_Precios TEXT
        )
    ''')

    # 2. Tablas dependientes
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS PRODUCTO (
            ID_Producto INTEGER PRIMARY KEY AUTOINCREMENT,
            Nombre TEXT NOT NULL,
            Precio REAL NOT NULL,
            Stock_Actual INTEGER NOT NULL,
            Marca TEXT,
            ID_Categoria INTEGER,
            FOREIGN KEY (ID_Categoria) REFERENCES CATEGORIA(ID_Categoria)
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS VENTA (
            ID_Venta INTEGER PRIMARY KEY AUTOINCREMENT,
            Fecha_Hora DATETIME NOT NULL,
            Importe_Total REAL NOT NULL,
            ID_Usuario INTEGER,
            ID_Cliente INTEGER,
            FOREIGN KEY (ID_Usuario) REFERENCES USUARIO(ID_Usuario),
            FOREIGN KEY (ID_Cliente) REFERENCES CLIENTE(ID_Cliente)
        )
    ''')

    # 3. Tabla asociativa de detalle de venta
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS DETALLE_VENTA (
            ID_Detalle INTEGER PRIMARY KEY AUTOINCREMENT,
            Cantidad_Vendida INTEGER NOT NULL,
            Precio_Unitario REAL DEFAULT 0,
            Subtotal REAL NOT NULL,
            ID_Venta INTEGER,
            ID_Producto INTEGER,
            FOREIGN KEY (ID_Venta) REFERENCES VENTA(ID_Venta),
            FOREIGN KEY (ID_Producto) REFERENCES PRODUCTO(ID_Producto)
        )
    ''')

    conexion.commit()
    conexion.close()
    print("Base de datos creada exitosamente.")


if __name__ == "__main__":
    inicializar_bd()
