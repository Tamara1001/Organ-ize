#!/bin/bash
# Hoja de contacto: una fila por toma.  bash Trailer/hoja.sh salida.jpg toma1 toma2 ...   (C: columnas por fila)
O=$1; shift; B=${BASE:-Trailer/salida/muestra}; F=(); for t in "$@"; do F+=("$B/$t"/c*.jpg); done
magick montage "${F[@]}" -resize ${A:-480}x -geometry +3+3 -tile ${C:-4}x "$O"
