export function buildCreateRequestPayload(values) {
  const floor = values.floor.trim();
  const room = values.room.trim();

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category,
    location: {
      building: values.building,
      ...(floor ? { floor } : {}),
      ...(room ? { room } : {}),
    },
  };
}

export function createRequestApi(client) {
  return {
    async createRequest(values) {
      const response = await client.post('/requests', buildCreateRequestPayload(values));
      const request = response.data?.request;

      if (
        response.data?.success !== true ||
        !request ||
        typeof request.requestId !== 'string' ||
        !request.requestId.trim()
      ) {
        throw new Error(
          'The server did not return a request ID. Please contact support before retrying.'
        );
      }

      return request;
    },
  };
}
