// 1. Configurar as coordenadas base
        const pontoA = [-47.8972, -22.0233]; // São Paulo (Origem do Usuário)
        
        // Coordenadas simuladas para nossos alertas interativos (entre SP e Campinas)
        const coordBloqueio = [-46.85, -23.18]; // Próximo a Jundiaí
        const coordSubindo = [-46.95, -23.00];  // Próximo a Vinhedo
        const coordUser = [-46.68, -23.50];     // Ponto próximo à origem

        // 2. Inicializar o Mapa OpenLayers focado na região de São Paulo/Campinas
        const map = new ol.Map({
            target: 'map-container',
            layers: [
                new ol.layer.Tile({
                    source: new ol.source.OSM() // Camada do OpenStreetMap real
                })
            ],
            view: new ol.View({
                center: ol.proj.fromLonLat([-46.8, -23.2]), // Centro inicial
                zoom: 9
            })
        });

        // 3. Criar a camada vetorial para renderizar as rotas desenhadas na API OSRM
        const vetorSource = new ol.source.Vector();
        const vetorLayer = new ol.layer.Vector({
            source: vetorSource,
            style: new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: '#3b82f6', // Azul Premium correspondente à nossa var(--action-blue)
                    width: 6
                })
            })
        });
        map.addLayer(vetorLayer);

        // 4. Associar os elementos HTML estilizados como Overlays flutuantes no OpenLayers
        const overlayBloqueio = new ol.Overlay({
            position: ol.proj.fromLonLat(coordBloqueio),
            positioning: 'bottom-center',
            element: document.getElementById('overlay-bloqueio'),
            stopEvent: false
        });
        map.addOverlay(overlayBloqueio);

        const overlaySubindo = new ol.Overlay({
            position: ol.proj.fromLonLat(coordSubindo),
            positioning: 'bottom-center',
            element: document.getElementById('overlay-subindo'),
            stopEvent: false
        });
        map.addOverlay(overlaySubindo);

        const overlayUser = new ol.Overlay({
            position: ol.proj.fromLonLat(coordUser),
            positioning: 'bottom-center',
            element: document.getElementById('overlay-user'),
            stopEvent: false
        });
        map.addOverlay(overlayUser);

        // 5. Função que faz a chamada da rota OSRM entre Ponto A e Ponto B e desenha no mapa
        function drawRoute(coordOrigem, coordDestino) {
            const urlOSRM = `https://router.project-osrm.org/route/v1/driving/${coordOrigem.join(',')};${coordDestino.join(',')}?overview=full&geometries=geojson`;

            fetch(urlOSRM)
                .then(response => response.json())
                .then(data => {
                    if (data.routes && data.routes.length > 0) {
                        // Limpar rotas antigas antes de desenhar a nova
                        vetorSource.clear();

                        const rotaGeometria = data.routes[0].geometry;

                        // Converter a geometria GeoJSON recebida da API para a projeção do OpenLayers
                        const format = new ol.format.GeoJSON();
                        const featureRota = format.readFeature(rotaGeometria, {
                            dataProjection: 'EPSG:4326',
                            featureProjection: 'EPSG:3857'
                        });

                        // Adiciona a linha da rota no mapa
                        vetorSource.addFeature(featureRota);
                        
                        // Ajusta suavemente o enquadramento do mapa para exibir o caminho inteiro
                        map.getView().fit(vetorSource.getExtent(), { 
                            padding: [60, 60, 60, 60], 
                            duration: 1200 
                        });
                    } else {
                        alert('Não foi possível traçar uma rota segura para este local.');
                    }
                })
                .catch(error => {
                    console.error('Erro ao buscar a rota na API OSRM:', error);
                });
        }

        // Executar rota padrão inicial (São Paulo -> Campinas) ao carregar a página
        window.onload = function() {
            const coordCampinasDefault = [-47.0608, -22.9064];
            drawRoute(pontoA, coordCampinasDefault);
        };

        // 6. Função do campo de Busca com Geocodificação Real (Nominatim OpenStreetMap)
        function traceRoute() {
            const queryDestino = document.getElementById('destination').value;
            if (!queryDestino) {
                alert('Digite um destino para traçar a rota.');
                return;
            }

            // Busca as coordenadas geográficas do local digitado usando Nominatim
            const urlGeocode = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryDestino)}&limit=1`;

            fetch(urlGeocode)
                .then(res => res.json())
                .then(data => {
                    if (data && data.length > 0) {
                        const lon = parseFloat(data[0].lon);
                        const lat = parseFloat(data[0].lat);
                        const coordDestinoReal = [lon, lat];

                        // Traça a rota segura de São Paulo até o destino geocodificado
                        drawRoute(pontoA, coordDestinoReal);
                    } else {
                        alert('Destino não encontrado. Tente digitar o nome de outra cidade.');
                    }
                })
                .catch(err => {
                    console.error('Erro na geocodificação:', err);
                    alert('Ocorreu um erro ao localizar o destino.');
                });
        }

        // Função utilitária para atualização futura de sensores no Banco de Dados
        function updateDashboardData(vias, alagamentos) {
            document.getElementById('vias-count').innerText = vias.toString().padStart(2, '0');
            document.getElementById('alagamentos-count').innerText = alagamentos.toString().padStart(2, '0');
        }