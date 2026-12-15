// READ: steps 1 and 4 of the "GET Functionality" plan in README.md.
function getAndRenderDB() {
  axios({
    method: 'GET',
    url: '/us',
  })
    .then((response) => {
      const dbList = document.getElementById('dbList');

      // Empty the list first, so refreshing never shows duplicates:
      dbList.innerHTML = '';

      for (const person of response.data) {
        const li = document.createElement('li');

        // textContent (not innerHTML) so a name like "<b>hi</b>"
        // shows up as plain text instead of running as HTML:
        const label = document.createElement('span');
        label.textContent = `${person.name} is ${person.ishungry ? 'hungry 🍕' : 'not hungry'}`;

        const toggleButton = document.createElement('button');
        toggleButton.textContent = 'toggle hungry';
        toggleButton.onclick = () => toggleHungry(person.id);

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'delete';
        deleteButton.onclick = () => deletePerson(person.id);

        li.append(label, toggleButton, deleteButton);
        dbList.append(li);
      }
    })
    .catch((error) => {
      console.log('GET /us failed:', error);
    });
}

// CREATE: steps 2 and 5 of the "POST Functionality" plan.
function handleSubmit(event) {
  event.preventDefault();

  const nameInput = document.getElementById('nameInput');
  const name = nameInput.value.trim();

  if (name === '') {
    return;
  }

  axios({
    method: 'POST',
    url: '/us',
    data: { name: name },
  })
    .then((response) => {
      nameInput.value = '';
      getAndRenderDB();
    })
    .catch((error) => {
      console.log('POST /us failed:', error);
    });
}

// UPDATE: steps 2 and 5 of the "PUT Functionality" plan.
function toggleHungry(id) {
  axios({
    method: 'PUT',
    url: `/us/${id}`,
  })
    .then((response) => {
      getAndRenderDB();
    })
    .catch((error) => {
      console.log(`PUT /us/${id} failed:`, error);
    });
}

// DELETE: steps 2 and 5 of the "DELETE Functionality" plan.
function deletePerson(id) {
  axios({
    method: 'DELETE',
    url: `/us/${id}`,
  })
    .then((response) => {
      getAndRenderDB();
    })
    .catch((error) => {
      console.log(`DELETE /us/${id} failed:`, error);
    });
}

// Call the function so that it executes when our web
// app loads up initially:
getAndRenderDB();
