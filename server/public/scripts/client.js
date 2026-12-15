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

      // The list is rebuilt from scratch, so a row that was being
      // edited is gone now (its unsaved typing is thrown away):
      cancelOpenEdit = null;

      for (const person of response.data) {
        const li = document.createElement('li');

        // A class for style.css, so hungry rows can look hungry:
        li.className = person.ishungry ? 'hungry' : 'full';

        // textContent (not innerHTML) so a name like "<b>hi</b>"
        // shows up as plain text instead of running as HTML:
        const label = document.createElement('span');
        label.textContent = `${person.name} is ${person.ishungry ? 'hungry 🍕' : 'not hungry'}`;

        // Clicking "edit" swaps this row into edit mode (see startEditing):
        const editButton = document.createElement('button');
        editButton.textContent = 'edit';
        editButton.onclick = () => startEditing(li, person);

        const toggleButton = document.createElement('button');
        toggleButton.textContent = 'toggle hungry';
        toggleButton.onclick = () => toggleHungry(person.id);

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'delete';
        deleteButton.onclick = () => deletePerson(person.id);

        li.append(label, editButton, toggleButton, deleteButton);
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
      // A new person! Fire the big confetti (see party.js):
      celebrate('big', ['🦄', '🎉']);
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
      celebrate('small', ['🍕']);
    })
    .catch((error) => {
      console.log(`PUT /us/${id} failed:`, error);
    });
}

// Only one row can be in edit mode at a time. While a row is being
// edited, this holds a function that puts that row back to normal:
let cancelOpenEdit = null;

// UPDATE: step 1 of the "EDIT NAME Functionality" plan.
// Swaps one row's label and buttons for an input, "save" and "cancel".
function startEditing(li, person) {
  // If another row is already being edited, put it back first:
  if (cancelOpenEdit !== null) {
    cancelOpenEdit();
  }

  // Remember what the row looks like now, so "cancel" can restore it:
  const normalContents = Array.from(li.childNodes);

  // Setting .value (not innerHTML) keeps a name like "<b>hi</b>" as plain text:
  const input = document.createElement('input');
  input.className = 'editInput';
  input.value = person.name;

  const saveButton = document.createElement('button');
  saveButton.textContent = 'save';

  const cancelButton = document.createElement('button');
  cancelButton.textContent = 'cancel';

  function stopEditing() {
    li.replaceChildren(...normalContents);
    cancelOpenEdit = null;
  }

  function save() {
    // Name not changed? Nothing to send, so just leave edit mode:
    if (input.value.trim() === person.name) {
      stopEditing();
      return;
    }

    saveName(person.id, input.value);
  }

  saveButton.onclick = save;
  cancelButton.onclick = stopEditing;
  input.onkeydown = (event) => {
    if (event.key === 'Enter') {
      save();
    } else if (event.key === 'Escape') {
      stopEditing();
    }
  };

  li.replaceChildren(input, saveButton, cancelButton);
  cancelOpenEdit = stopEditing;

  // Put the cursor in the input with the old name selected,
  // so typing replaces it straight away:
  input.focus();
  input.select();
}

// UPDATE: steps 2 and 5 of the "EDIT NAME Functionality" plan.
function saveName(id, name) {
  name = name.trim();

  // Blank name? Don't send anything (the row stays in edit mode):
  if (name === '') {
    return;
  }

  axios({
    method: 'PUT',
    url: `/us/${id}/name`,
    data: { name: name },
  })
    .then((response) => {
      getAndRenderDB();
      celebrate('medium', ['✨']);
    })
    .catch((error) => {
      console.log(`PUT /us/${id}/name failed:`, error);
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
