export default Super =>
    class extends Super {

        // public
        [ "API_forward" ] ( ctx, { name, users, data } = {} ) {
            if ( name.startsWith( "/forward/" ) ) {
                this.api.publish( {
                    name,
                    users,
                    "data": [ data ],
                    "publisherId": ctx.connection.id,
                } );
            }

            return result( 200 );
        }
    };
