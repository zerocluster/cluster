export default Super =>
    class extends Super {

        // public
        [ "API_publish" ] ( ctx, namespace, { name, users, data } = {} ) {
            this.api.publish( {
                "name": `/cluster/${ namespace }/${ name }`,
                users,
                "data": [ data ],
                "publisherId": ctx.connection.id,
            } );

            return result( 200 );
        }
    };
