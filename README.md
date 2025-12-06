# Solidaridad KermESCOM

Prototipo frontend _e-commerce like_

[Más información aquí](https://github.com/cdelaof26/solidaridad_kermescom/tree/main/sys_requ.md)

### Desarrollo

#### Configuración del traductor PyWST
Es necesario modificar el archivo [`pywst_config`](pywst_config), 
para cambiar la ruta en la cual se encuentra el proyecto.

#### Descarga del traductor PyWST
```bash
# Clona PyWST
git clone https://github.com/cdelaof26/PyWST.git

# Ingresa al directorio
cd PyWST

# Inicia el traductor
python3 main.py -c -f /ruta/a/solidaridad_kermescom_frontend/pywst_config
```

#### TailwindCSS
Este proyecto utiliza TailwindCSS, es posible utilizar
[Standalone CLI](https://tailwindcss.com/blog/standalone-cli),

```bash
./tailwindcss-linux-x64 --input CSS/tin.css --output CSS/tout.css --watch --minify
```
