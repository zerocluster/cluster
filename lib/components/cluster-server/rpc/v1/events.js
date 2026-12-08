export default Super =>
    class extends Super {

        // public
        [ "API_forward" ] ( ctx, { name, users, data } = {} ) {
            this.api.publish( {
                "name": `/forward/${ name }`,
                users,
                "data": [ data ],
                "publisherId": ctx.connection.id,
            } );

            return result( 200 );
        }
    };
