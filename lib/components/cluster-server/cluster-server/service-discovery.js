export default class ServiceDiscovery {
    #version = 0;
    #hosts = {};
    #metadata = {};
    #latestMetadata = {};
    #services = {};

    // public
    setHostServices ( hostname, { version, appName, services } ) {
        let updated = false,
            host = this.#hosts[ hostname ];

        if ( !host ) {
            host = {
                "version": -1,
                hostname,
                appName,
                "services": new Map(),
            };
        }

        if ( version <= host.version ) return updated;

        host.version = version;

        // app name changed
        if ( host.appName !== appName ) {
            updated = true;

            host.appName = appName;
        }

        for ( const serviceName in services ) {

            // service exists
            if ( host.services.has( serviceName ) ) {
                const currentService = host.services.get( serviceName ),
                    currentMetadata = currentService.metadata;

                // service properties changed
                if ( currentService.hostname !== services[ serviceName ].hostname || currentService.port !== services[ serviceName ].port || currentService.pathname !== services[ serviceName ].pathname ) {
                    updated = true;

                    currentService.hostname = services[ serviceName ].hostname;
                    currentService.port = services[ serviceName ].port;
                    currentService.pathname = services[ serviceName ].pathname;
                }

                // compare metadata
                for ( const [ metadataName, metadata ] of Object.entries( services[ serviceName ].metadata ) ) {
                    if ( currentMetadata[ metadataName ] ) {

                        // metadata updated
                        if ( metadata.version > currentMetadata[ metadataName ].version ) {
                            currentMetadata[ metadataName ] = metadata;
                        }
                    }

                    // metadata added
                    else {
                        currentMetadata[ metadataName ] = metadata;
                    }
                }

                for ( const metadataName in currentMetadata ) {

                    // metadata deleted
                    if ( !( metadataName in services[ serviceName ].metadata ) ) {
                        delete currentMetadata[ metadataName ];
                    }
                }
            }

            // service added
            else {
                updated = true;

                // copy, because metadata is modified in place on further updates
                host.services.set( serviceName, {
                    ...services[ serviceName ],
                    "metadata": { ...services[ serviceName ].metadata },
                } );
            }
        }

        for ( const serviceName of host.services.keys() ) {

            // service deleted
            if ( !services[ serviceName ] ) {
                updated = true;

                host.services.delete( serviceName );
            }
        }

        if ( host.services.size ) {
            this.#hosts[ hostname ] = host;
        }
        else {
            delete this.#hosts[ hostname ];
        }

        if ( this.#buildMetadata() ) {
            updated = true;
        }

        if ( updated ) {
            this.#buildServices();
        }

        return updated;
    }

    deleteHost ( hostname ) {
        let updated = false;

        if ( hostname in this.#hosts ) {
            updated = true;

            delete this.#hosts[ hostname ];
        }

        if ( this.#buildMetadata() ) {
            updated = true;
        }

        if ( updated ) {
            this.#buildServices();
        }

        return updated;
    }

    getUpdate () {
        return {
            "version": this.#version,
            "services": this.#services,
            "metadata": this.#metadata,
        };
    }

    getServices ( { appName, serviceName } = {} ) {
        let services;

        if ( appName || serviceName ) {
            services = {};

            for ( const id in this.#services ) {
                for ( const service of this.#services[ id ] ) {
                    if ( appName && service.appName !== appName ) continue;
                    if ( serviceName && service.serviceName !== serviceName ) continue;

                    services[ id ] ??= [];
                    services[ id ].push( service );
                }
            }
        }
        else {
            services = this.#services;
        }

        return {
            "version": this.#version,
            services,
        };
    }

    getMetadata ( { metadataName, appName, serviceName } = {} ) {
        let metadata;

        if ( metadataName || appName || serviceName ) {
            metadata = {};

            for ( const name in this.#metadata ) {
                if ( metadataName && metadataName !== name ) continue;

                for ( const id in this.#metadata[ name ] ) {
                    const service = this.#metadata[ name ][ id ];

                    if ( appName && appName !== service.appName ) continue;
                    if ( serviceName && serviceName !== service.serviceName ) continue;

                    metadata[ name ] ??= {};
                    metadata[ name ][ id ] = service;
                }
            }
        }
        else {
            metadata = this.#metadata;
        }

        return {
            "version": this.#version,
            metadata,
        };
    }

    // private
    #buildMetadata () {
        let updated = false;

        const metadata = {},
            ids = new Set();

        // merge the latest version of metadata for name / app / service;
        // it is kept in #latestMetadata even if the host that owns it is deleted
        for ( const host of Object.values( this.#hosts ) ) {
            for ( const [ serviceName, service ] of host.services.entries() ) {
                const id = `${ host.appName }/${ serviceName }`;

                ids.add( id );

                for ( const [ name, item ] of Object.entries( service.metadata ) ) {
                    const current = this.#latestMetadata[ name ]?.[ id ];

                    if ( current && item.version <= current.version ) continue;

                    this.#latestMetadata[ name ] ??= {};
                    this.#latestMetadata[ name ][ id ] = {
                        "appName": host.appName,
                        serviceName,
                        "data": item.data,
                        "version": item.version,
                    };
                }
            }
        }

        // remove metadata of services that do not exist on any host and empty sections
        for ( const name in this.#latestMetadata ) {
            for ( const id in this.#latestMetadata[ name ] ) {
                if ( !ids.has( id ) ) {
                    delete this.#latestMetadata[ name ][ id ];
                }
            }

            if ( !Object.keys( this.#latestMetadata[ name ] ).length ) {
                delete this.#latestMetadata[ name ];
            }
        }

        // build public metadata (latest version without data means deleted metadata)
        for ( const name in this.#latestMetadata ) {
            for ( const [ id, item ] of Object.entries( this.#latestMetadata[ name ] ) ) {
                if ( item.data === undefined ) continue;

                metadata[ name ] ??= {};
                metadata[ name ][ id ] = {
                    "appName": item.appName,
                    "serviceName": item.serviceName,
                    "data": item.data,
                };
            }
        }

        // metadata deleted or updated
        for ( const name in this.#metadata ) {
            for ( const id in this.#metadata[ name ] ) {
                const current = metadata[ name ]?.[ id ];

                if ( !current || current.data !== this.#metadata[ name ][ id ].data ) {
                    updated = true;

                    break;
                }
            }

            if ( updated ) break;
        }

        // metadata added
        if ( !updated ) {
            for ( const name in metadata ) {
                for ( const id in metadata[ name ] ) {
                    if ( !this.#metadata[ name ]?.[ id ] ) {
                        updated = true;

                        break;
                    }
                }

                if ( updated ) break;
            }
        }

        if ( updated ) {
            this.#metadata = metadata;
        }

        return updated;
    }

    #buildServices () {
        this.#version++;

        this.#services = {};

        for ( const host of Object.values( this.#hosts ) ) {
            for ( const [ serviceName, service ] of host.services.entries() ) {
                const id = `${ host.appName }/${ serviceName }`;

                this.#services[ id ] ??= [];
                this.#services[ id ].push( {
                    "appName": host.appName,
                    serviceName,
                    "uri": `//${ host.hostname }:${ service.port }${ service.pathname }`,
                    "hostname": service.hostname,
                } );
            }
        }
    }
}
