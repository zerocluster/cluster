export default Super =>
    class extends Super {
        #connections = {};

        // public
        async [ "API_set-host-services" ] ( ctx, { version, appName, services } ) {
            const connection = ctx.connection,
                hostname = connection.remoteAddress.toString();

            if ( this.#connections[ hostname ] ) {
                if ( connection !== this.#connections[ hostname ] ) {
                    return result( [ 400, "Connection already exists" ] );
                }
            }
            else {
                this.#connections[ hostname ] = connection;

                connection.once( "disconnect", this.#onDisconnect.bind( this ) );
            }

            const updated = this.app.clusterServer.serviceDiscovery.setHostServices( hostname, { version, appName, services } );

            if ( updated ) {
                this.app.publishToRpc( "service-discovery/update", this.app.clusterServer.serviceDiscovery.getUpdate() );
            }

            return result( 200 );
        }

        async [ "API_get-update" ] ( ctx ) {
            return result( 200, this.app.clusterServer.serviceDiscovery.getUpdate() );
        }

        async [ "API_get-services" ] ( ctx, { appName, serviceName } = {} ) {
            return result( 200, this.app.clusterServer.serviceDiscovery.getServices( { appName, serviceName } ) );
        }

        async [ "API_get-metadata" ] ( ctx, { metadataName, appName, serviceName } = {} ) {
            return result( 200, this.app.clusterServer.serviceDiscovery.getMetadata( { metadataName, appName, serviceName } ) );
        }

        // private
        #onDisconnect ( connection ) {
            const hostname = connection.remoteAddress.toString();

            if ( !this.#connections[ hostname ] ) return;

            delete this.#connections[ hostname ];

            const updated = this.app.clusterServer.serviceDiscovery.deleteHost( hostname );

            if ( updated ) {
                this.app.publishToRpc( "service-discovery/update", this.app.clusterServer.serviceDiscovery.getUpdate() );
            }
        }
    };
