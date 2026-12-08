export default Super =>
    class extends Super {

        // public
        [ "API_forward" ] ( ctx, { name, data, users } = {} ) {
            if ( name.startsWith( "/forward/" ) ) {
                this.api.publish( {
                    name,
                    "data": [ data ],
                    users,
                    "publisherId": ctx.connection.id,
                } );
            }

            return result( 200 );
        }
    };
