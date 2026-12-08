export default Super =>
    class extends Super {

        // public
        [ "API_forward" ] ( ctx, namespace, { name, users, data } = {} ) {
            this.api.publish( {
                "name": `/forward/${ namespace }/${ name }`,
                users,
                "data": [ data ],
                "publisherId": ctx.connection.id,
            } );

            return result( 200 );
        }
    };
